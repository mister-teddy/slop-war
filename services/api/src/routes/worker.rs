// Endpoints for GitHub Actions, authenticated with the shared `X-Worker-Secret` header, so
// workflows never need AWS credentials.

use std::collections::{BTreeMap, BTreeSet};

use axum::Json;
use axum::extract::State;
use axum::http::HeaderMap;
use serde::{Deserialize, Serialize};

use super::auth::unsub_url;
use crate::app::Shared;
use crate::crypto;
use crate::error::{ApiError, ApiResult};
use crate::validate;

fn require_worker(s: &Shared, headers: &HeaderMap) -> ApiResult<()> {
    let given = headers.get("x-worker-secret").and_then(|v| v.to_str().ok()).unwrap_or("");
    if crypto::ct_eq(given, &s.cfg.worker_secret) { Ok(()) } else { Err(ApiError::unauthorized("bad worker secret")) }
}

#[derive(Deserialize)]
pub struct RecipientsReq {
    handles: Vec<String>,
}

#[derive(Serialize)]
pub struct Recipient {
    email: String,
    digest_pref: String,
    unsub_url: String,
}

/// `POST /worker/recipients`: who to email for a digest batch. Only verified accounts with
/// digests on are returned; everyone else is silently left out.
pub async fn recipients(
    State(s): State<Shared>,
    headers: HeaderMap,
    Json(req): Json<RecipientsReq>,
) -> ApiResult<Json<BTreeMap<String, Recipient>>> {
    require_worker(&s, &headers)?;
    if req.handles.len() > 1000 {
        return Err(ApiError::bad_request("at most 1000 handles per request"));
    }
    let handles: Vec<String> = req.handles.into_iter().filter(|h| validate::handle(h)).collect::<BTreeSet<_>>().into_iter().collect();
    let users = s.db.users(&handles).await?;
    Ok(Json(
        users
            .into_iter()
            .filter(|u| u.email_verified && u.digest_pref == "daily")
            .map(|u| {
                let r = Recipient { unsub_url: unsub_url(&s, &u.handle), email: u.email, digest_pref: u.digest_pref };
                (u.handle, r)
            })
            .collect(),
    ))
}
