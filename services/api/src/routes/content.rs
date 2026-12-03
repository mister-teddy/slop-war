// Scoped writes to GitHub: creations go to the caller's own `users/<handle>` branch and
// challenges to `ledger:queue/challenges/`. Both are create-only (history is immutable).

use std::time::Duration;

use axum::Json;
use axum::body::Bytes;
use axum::extract::{Path, State};
use axum::http::{HeaderMap, StatusCode, header};
use serde::Deserialize;
use serde_json::{Value, json};

use super::{ensure_user_branch, now_iso, user_branch};
use crate::app::{AuthUser, Shared};
use crate::error::{ApiError, ApiResult};
use crate::github::Write;
use crate::validate;

const ATTEMPTS: u32 = 4;
const LEDGER: &str = "ledger";

fn require_github(s: &Shared) -> ApiResult<()> {
    if s.github.enabled() { Ok(()) } else { Err(ApiError::unavailable("GitHub storage is not configured")) }
}

async fn backoff(attempt: u32) {
    tokio::time::sleep(Duration::from_millis(150 * u64::from(attempt + 1))).await;
}

/// `PUT /creations/{race|unit|bot}/{id}`: publish the next version. A JSON body is stored as
/// `v<n>.json`; a `text/*` or `application/typescript` body as `v<n>.ts`.
pub async fn put_creation(
    State(s): State<Shared>,
    AuthUser(handle): AuthUser,
    Path((kind, id)): Path<(String, String)>,
    headers: HeaderMap,
    body: Bytes,
) -> ApiResult<(StatusCode, Json<Value>)> {
    require_github(&s)?;
    let dir = validate::kind_dir(&kind).ok_or_else(|| ApiError::not_found("kind must be race, unit or bot"))?;
    if !validate::creation_id(&id) {
        return Err(ApiError::bad_request("id must be 1-40 lowercase letters, digits or single hyphens"));
    }
    let content_type = headers
        .get(header::CONTENT_TYPE)
        .and_then(|v| v.to_str().ok())
        .unwrap_or("")
        .to_ascii_lowercase();
    let (ext, content) = if content_type.starts_with("application/json") {
        let value: Value = serde_json::from_slice(&body).map_err(|e| ApiError::bad_request(format!("invalid JSON: {e}")))?;
        if !value.is_object() {
            return Err(ApiError::bad_request("a creation must be a JSON object"));
        }
        ("json", serde_json::to_vec_pretty(&value)?)
    } else if content_type.starts_with("text/") || content_type.starts_with("application/typescript") {
        std::str::from_utf8(&body).map_err(|_| ApiError::bad_request("source must be UTF-8"))?;
        ("ts", body.to_vec())
    } else {
        return Err(ApiError::new(StatusCode::UNSUPPORTED_MEDIA_TYPE, "send application/json or text/typescript"));
    };
    if content.iter().all(u8::is_ascii_whitespace) {
        return Err(ApiError::bad_request("empty creation"));
    }

    let branch = user_branch(&handle);
    ensure_user_branch(&s, &handle).await?;
    let folder = format!("{dir}/{id}");
    for attempt in 0..ATTEMPTS {
        let files = s.github.list_dir(&branch, &folder).await?;
        let version = files.iter().filter_map(|f| validate::version_of(f)).max().unwrap_or(0) + 1;
        let path = format!("{folder}/v{version}.{ext}");
        match s.github.create_file(&branch, &path, &content, &format!("{dir}/{id}: v{version}"), &handle).await? {
            Write::Created => {
                let raw = format!("https://raw.githubusercontent.com/{}/refs/heads/{branch}/{path}", s.github.repo());
                return Ok((
                    StatusCode::CREATED,
                    Json(json!({ "kind": dir, "id": id, "version": version, "branch": branch, "path": path, "url": raw })),
                ));
            }
            Write::Exists | Write::Conflict => backoff(attempt).await,
        }
    }
    Err(ApiError::conflict("too many concurrent writes, try again"))
}

#[derive(Deserialize)]
pub struct ChallengeReq {
    /// Handle of the player being challenged.
    defender: String,
    /// Challenger's content, e.g. `bots/rush` (latest) or `bots/rush/v3`.
    entry: String,
    /// Defender's content to fight against.
    defender_entry: String,
    map: Option<String>,
}

/// `POST /challenges`: queue a match for the next `batch-matches` run.
pub async fn create_challenge(
    State(s): State<Shared>,
    AuthUser(handle): AuthUser,
    Json(req): Json<ChallengeReq>,
) -> ApiResult<(StatusCode, Json<Value>)> {
    require_github(&s)?;
    let defender = req.defender.trim().to_lowercase();
    if !validate::entry_ref(&req.entry) || !validate::entry_ref(&req.defender_entry) {
        return Err(ApiError::bad_request("entries look like bots/<id> or bots/<id>/v<n> (also races/, units/)"));
    }
    if req.map.as_deref().is_some_and(|m| !validate::creation_id(m)) {
        return Err(ApiError::bad_request("invalid map id"));
    }
    if defender == handle {
        return Err(ApiError::bad_request("you can't challenge yourself"));
    }
    let me = s.db.user(&handle).await?.ok_or_else(|| ApiError::not_found("account not found"))?;
    if !me.email_verified {
        return Err(ApiError::forbidden("verify your email before challenging other players"));
    }
    if !validate::handle(&defender) || s.db.user(&defender).await?.is_none() {
        return Err(ApiError::not_found("no such player"));
    }

    let id = ulid::Ulid::generate().to_string();
    let challenge = json!({
        "id": id,
        "challenger": handle,
        "defender": defender,
        "challenger_entry": req.entry,
        "defender_entry": req.defender_entry,
        "map": req.map,
        "created_at": now_iso(),
    });
    let content = serde_json::to_vec_pretty(&challenge)?;
    let path = format!("queue/challenges/{id}.json");
    s.github
        .ensure_branch(LEDGER, "# Slop War ledger\n\nMatch queue, results, registry and leaderboard. Written by the API and GitHub Actions.\n")
        .await?;
    for attempt in 0..ATTEMPTS {
        match s.github.create_file(LEDGER, &path, &content, &format!("challenge: {handle} vs {defender}"), &handle).await? {
            Write::Created => return Ok((StatusCode::ACCEPTED, Json(challenge))),
            Write::Exists => return Err(ApiError::conflict("duplicate challenge id")),
            Write::Conflict => backoff(attempt).await,
        }
    }
    Err(ApiError::conflict("the match queue is busy, try again"))
}
