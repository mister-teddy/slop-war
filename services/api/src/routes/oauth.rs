// GitHub OAuth sign-in. The `state` nonce is bound to an HttpOnly cookie (login CSRF), and
// the session JWT goes back to the SPA in the URL fragment so it never reaches server logs.
//
// Account resolution: known GitHub id -> that account; else an account with the same email
// gets linked (GitHub only reports verified emails); else a new account is created.

use axum::extract::{Query, State};
use axum::http::{HeaderMap, header};
use axum::response::{IntoResponse, Redirect, Response};
use serde::Deserialize;
use serde_json::json;

use super::{ensure_user_branch, now_iso};
use crate::app::Shared;
use crate::crypto;
use crate::db::{Taken, User, user_pk};
use crate::error::{ApiError, ApiResult};
use crate::validate;

const COOKIE: &str = "gh_oauth";

fn redirect_uri(s: &Shared) -> String {
    format!("{}/auth/github/callback", s.cfg.api_url)
}

fn client(s: &Shared) -> ApiResult<(&str, &str)> {
    match (&s.cfg.github_client_id, &s.cfg.github_client_secret) {
        (Some(id), Some(secret)) => Ok((id, secret)),
        _ => Err(ApiError::unavailable("GitHub sign-in is not configured")),
    }
}

fn cookie_attrs(s: &Shared) -> &'static str {
    if s.cfg.api_url.starts_with("https://") {
        "Path=/auth/github; HttpOnly; Secure; SameSite=Lax"
    } else {
        "Path=/auth/github; HttpOnly; SameSite=Lax"
    }
}

pub async fn start(State(s): State<Shared>) -> ApiResult<Response> {
    let (client_id, _) = client(&s)?;
    let nonce = crypto::random_token();
    let url = reqwest::Url::parse_with_params(
        "https://github.com/login/oauth/authorize",
        &[("client_id", client_id), ("redirect_uri", &redirect_uri(&s)), ("scope", "read:user user:email"), ("state", &nonce)],
    )
    .map_err(anyhow::Error::from)?;
    let cookie = format!("{COOKIE}={nonce}; Max-Age=600; {}", cookie_attrs(&s));
    Ok(([(header::SET_COOKIE, cookie)], Redirect::to(url.as_str())).into_response())
}

#[derive(Deserialize)]
pub struct CallbackQuery {
    code: Option<String>,
    state: Option<String>,
}

pub async fn callback(State(s): State<Shared>, headers: HeaderMap, Query(q): Query<CallbackQuery>) -> Response {
    let clear = format!("{COOKIE}=; Max-Age=0; {}", cookie_attrs(&s));
    let target = match sign_in(&s, &headers, q).await {
        Ok(handle) => match crypto::issue_jwt(&s.cfg.jwt_secret, &handle) {
            Ok(token) => format!("{}/#auth={token}&handle={handle}", s.cfg.frontend_url),
            Err(e) => error_target(&s, &ApiError::from(e)),
        },
        Err(e) => error_target(&s, &e),
    };
    ([(header::SET_COOKIE, clear)], Redirect::to(&target)).into_response()
}

fn error_target(s: &Shared, e: &ApiError) -> String {
    let msg: String = e.message.chars().map(|c| if c.is_ascii_alphanumeric() { c } else { '+' }).collect();
    format!("{}/#auth_error={msg}", s.cfg.frontend_url)
}

fn cookie_nonce(headers: &HeaderMap) -> Option<&str> {
    headers
        .get_all(header::COOKIE)
        .iter()
        .filter_map(|v| v.to_str().ok())
        .flat_map(|v| v.split(';'))
        .find_map(|kv| kv.trim().strip_prefix(COOKIE)?.strip_prefix('='))
}

async fn sign_in(s: &Shared, headers: &HeaderMap, q: CallbackQuery) -> ApiResult<String> {
    let (client_id, client_secret) = client(s)?;
    let (Some(code), Some(state)) = (q.code, q.state) else {
        return Err(ApiError::bad_request("GitHub sign-in was cancelled"));
    };
    if !cookie_nonce(headers).is_some_and(|n| crypto::ct_eq(n, &state)) {
        return Err(ApiError::bad_request("sign-in expired, please try again"));
    }

    #[derive(Deserialize)]
    struct TokenRes {
        access_token: Option<String>,
    }
    let token: TokenRes = s
        .http
        .post("https://github.com/login/oauth/access_token")
        .header("Accept", "application/json")
        .json(&json!({ "client_id": client_id, "client_secret": client_secret, "code": code, "redirect_uri": redirect_uri(s) }))
        .send()
        .await?
        .error_for_status()?
        .json()
        .await?;
    let access = token.access_token.ok_or_else(|| ApiError::bad_request("GitHub rejected the sign-in"))?;

    #[derive(Deserialize)]
    struct GhUser {
        id: u64,
        login: String,
    }
    #[derive(Deserialize)]
    struct GhEmail {
        email: String,
        primary: bool,
        verified: bool,
    }
    let gh = |path: &str| {
        s.http
            .get(format!("https://api.github.com/{path}"))
            .bearer_auth(&access)
            .header("Accept", "application/vnd.github+json")
            .header("X-GitHub-Api-Version", "2022-11-28")
    };
    let user: GhUser = gh("user").send().await?.error_for_status()?.json().await?;
    let emails: Vec<GhEmail> = gh("user/emails").send().await?.error_for_status()?.json().await?;
    let email = emails
        .iter()
        .filter(|e| e.verified)
        .max_by_key(|e| e.primary)
        .map(|e| e.email.to_lowercase())
        .ok_or_else(|| ApiError::bad_request("your GitHub account has no verified email"))?;

    if let Some(handle) = s.db.handle_for_github(user.id).await? {
        return Ok(handle);
    }
    if let Some(handle) = s.db.handle_for_email(&email).await? {
        let existing = s.db.user(&handle).await?.ok_or_else(|| anyhow::anyhow!("dangling email lock for {handle}"))?;
        return match s.db.link_github(&handle, user.id, !existing.email_verified).await? {
            Ok(()) => Ok(handle),
            // linked concurrently by a parallel callback
            Err(_) => s.db.handle_for_github(user.id).await?.ok_or_else(|| ApiError::conflict("GitHub account already linked")),
        };
    }

    // new account: try the login as handle, then a few variants
    let base = validate::handle_from_login(&user.login);
    let mut candidates = vec![base.clone(), format!("{}-gh", &base[..base.len().min(29)])];
    for _ in 0..3 {
        candidates.push(format!("{}-{}", &base[..base.len().min(27)], rand::random_range(1000..10000)));
    }
    for handle in candidates.into_iter().filter(|h| validate::handle(h)) {
        let new_user = User {
            pk: user_pk(&handle),
            handle: handle.clone(),
            email: email.clone(),
            password_hash: None,
            github_id: Some(user.id),
            email_verified: true,
            verify_token_hash: None,
            digest_pref: "daily".into(),
            created_at: now_iso(),
        };
        match s.db.create_user(&new_user).await? {
            Ok(()) => {
                if let Err(e) = ensure_user_branch(s, &handle).await {
                    tracing::warn!("could not create branch for {handle}: {e:#}");
                }
                return Ok(handle);
            }
            Err(Taken::Handle) => continue,
            Err(_) => return Err(ApiError::conflict("this GitHub account or email was just registered, try again")),
        }
    }
    Err(ApiError::conflict("could not find a free handle"))
}
