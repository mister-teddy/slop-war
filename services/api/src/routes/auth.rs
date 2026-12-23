// Browser/email redirect links: email verification and RFC 8058 one-click unsubscribe.
// Registration and login live in the GraphQL API (`POST /graphql`).

use axum::extract::{Query, State};
use axum::response::{Html, Redirect};
use serde::Deserialize;

use crate::app::Shared;
use crate::crypto;
use crate::email::card;
use crate::error::{ApiError, ApiResult};
use crate::validate;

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
    let site = &s.cfg.frontend_url;
    Ok(Html(card(site, "Unsubscribed", "You can turn battle reports back on in the Bot Arena.", (site, "Play"))))
}
