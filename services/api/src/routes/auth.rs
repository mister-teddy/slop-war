// Email + password accounts, email verification and one-click unsubscribe.

use axum::Json;
use axum::extract::{Query, State};
use axum::http::StatusCode;
use axum::response::{Html, Redirect};
use serde::Deserialize;

use super::{Session, ensure_user_branch, now_iso};
use crate::app::Shared;
use crate::crypto;
use crate::db::{Taken, User, user_pk};
use crate::error::{ApiError, ApiResult};
use crate::validate;

#[derive(Deserialize)]
pub struct RegisterReq {
    handle: String,
    email: String,
    password: String,
}

pub async fn register(State(s): State<Shared>, Json(req): Json<RegisterReq>) -> ApiResult<(StatusCode, Json<Session>)> {
    let handle = req.handle.trim().to_lowercase();
    let email = req.email.trim().to_lowercase();
    if !validate::handle(&handle) {
        return Err(ApiError::bad_request("handle must be 3-32 lowercase letters, digits or single hyphens"));
    }
    if !validate::email(&email) {
        return Err(ApiError::bad_request("invalid email"));
    }
    if !validate::password(&req.password) {
        return Err(ApiError::bad_request("password must be 8-128 characters"));
    }

    let password = req.password;
    let password_hash = tokio::task::spawn_blocking(move || crypto::hash_password(&password)).await??;
    let verify_token = crypto::random_token();
    let user = User {
        pk: user_pk(&handle),
        handle: handle.clone(),
        email: email.clone(),
        password_hash: Some(password_hash),
        github_id: None,
        email_verified: false,
        verify_token_hash: Some(crypto::sha256_hex(&verify_token)),
        digest_pref: "daily".into(),
        created_at: now_iso(),
    };
    match s.db.create_user(&user).await? {
        Ok(()) => {}
        Err(Taken::Email) => return Err(ApiError::conflict("email is already registered")),
        Err(_) => return Err(ApiError::conflict("handle is taken")),
    }

    if let Err(e) = ensure_user_branch(&s, &handle).await {
        tracing::warn!("could not create branch for {handle}: {e:#}");
    }
    let link = format!("{}/auth/verify?handle={handle}&token={verify_token}", s.cfg.api_url);
    if let Err(e) = s.mail.send_verification(&email, &handle, &link).await {
        tracing::warn!("could not send verification email to {handle}: {e:#}");
    }

    let token = crypto::issue_jwt(&s.cfg.jwt_secret, &handle)?;
    Ok((StatusCode::CREATED, Json(Session { token, handle })))
}

#[derive(Deserialize)]
pub struct LoginReq {
    /// Handle or email.
    login: String,
    password: String,
}

pub async fn login(State(s): State<Shared>, Json(req): Json<LoginReq>) -> ApiResult<Json<Session>> {
    let login = req.login.trim().to_lowercase();
    let handle = if login.contains('@') {
        s.db.handle_for_email(&login).await?
    } else {
        Some(login).filter(|h| validate::handle(h))
    };
    let user = match &handle {
        Some(h) => s.db.user(h).await?,
        None => None,
    };
    let phc = user.as_ref().and_then(|u| u.password_hash.clone());
    let password = req.password;
    let ok = tokio::task::spawn_blocking(move || match phc {
        Some(phc) => crypto::verify_password(&password, &phc),
        None => {
            // same work as a real check, so response time doesn't reveal which accounts exist
            crypto::verify_password(&password, crypto::dummy_hash());
            false
        }
    })
    .await?;
    let Some(user) = user.filter(|_| ok) else {
        return Err(ApiError::unauthorized("wrong login or password"));
    };
    let token = crypto::issue_jwt(&s.cfg.jwt_secret, &user.handle)?;
    Ok(Json(Session { token, handle: user.handle }))
}

#[derive(Deserialize)]
pub struct TokenQuery {
    handle: String,
    token: String,
}

/// Link from the verification email; lands back on the SPA with `?verified=1|0`.
pub async fn verify(State(s): State<Shared>, Query(q): Query<TokenQuery>) -> ApiResult<Redirect> {
    let user = if validate::handle(&q.handle) { s.db.user(&q.handle).await? } else { None };
    let ok = match &user {
        Some(u) if u.email_verified => true,
        Some(u) => u.verify_token_hash.as_deref().is_some_and(|h| crypto::ct_eq(h, &crypto::sha256_hex(&q.token))),
        None => false,
    };
    if let Some(u) = user.filter(|u| ok && !u.email_verified) {
        s.db.mark_verified(&u.handle).await?;
    }
    Ok(Redirect::to(&format!("{}/?verified={}", s.cfg.frontend_url, u8::from(ok))))
}

pub fn unsub_url(s: &Shared, handle: &str) -> String {
    let token = crypto::keyed_token(&s.cfg.jwt_secret, "unsub", handle);
    format!("{}/unsub?handle={handle}&token={token}", s.cfg.api_url)
}

/// One-click unsubscribe (GET from the email body, POST for RFC 8058 `List-Unsubscribe-Post`).
pub async fn unsub(State(s): State<Shared>, Query(q): Query<TokenQuery>) -> ApiResult<Html<String>> {
    let valid = validate::handle(&q.handle) && crypto::ct_eq(&q.token, &crypto::keyed_token(&s.cfg.jwt_secret, "unsub", &q.handle));
    if !valid || s.db.user(&q.handle).await?.is_none() {
        return Err(ApiError::bad_request("invalid unsubscribe link"));
    }
    s.db.set_digest_pref(&q.handle, "off").await?;
    Ok(Html(format!(
        "<!doctype html><meta charset=utf-8><title>Unsubscribed</title>\
         <body style=\"font-family:system-ui;max-width:32rem;margin:4rem auto\">\
         <h1>You're unsubscribed</h1><p>No more battle digests for <b>{}</b>. \
         You can turn them back on from your <a href=\"{}\">Slop War</a> account.</p>",
        q.handle, s.cfg.frontend_url
    )))
}
