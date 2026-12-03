// The signed-in player's private account info and email preference.

use axum::Json;
use axum::extract::State;
use serde::Deserialize;
use serde_json::{Value, json};

use crate::app::{AuthUser, Shared};
use crate::error::{ApiError, ApiResult};

pub async fn get(State(s): State<Shared>, AuthUser(handle): AuthUser) -> ApiResult<Json<Value>> {
    let u = s.db.user(&handle).await?.ok_or_else(|| ApiError::not_found("account not found"))?;
    Ok(Json(json!({
        "handle": u.handle,
        "email": u.email,
        "email_verified": u.email_verified,
        "digest_pref": u.digest_pref,
        "github_linked": u.github_id.is_some(),
        "has_password": u.password_hash.is_some(),
        "created_at": u.created_at,
    })))
}

#[derive(Deserialize)]
pub struct UpdateMe {
    digest_pref: String,
}

pub async fn update(State(s): State<Shared>, user: AuthUser, Json(req): Json<UpdateMe>) -> ApiResult<Json<Value>> {
    if !matches!(req.digest_pref.as_str(), "daily" | "off") {
        return Err(ApiError::bad_request("digest_pref must be \"daily\" or \"off\""));
    }
    s.db.set_digest_pref(&user.0, &req.digest_pref).await?;
    get(State(s), user).await
}
