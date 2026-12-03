pub mod auth;
pub mod content;
pub mod me;
pub mod oauth;
pub mod worker;

use serde::Serialize;

use crate::app::AppState;

/// Returned by every sign-in path; the SPA stores the token and sends it as a bearer token.
#[derive(Serialize)]
pub struct Session {
    pub token: String,
    pub handle: String,
}

pub fn now_iso() -> String {
    time::OffsetDateTime::now_utc().format(&time::format_description::well_known::Rfc3339).unwrap_or_default()
}

pub fn user_branch(handle: &str) -> String {
    format!("users/{handle}")
}

/// Create `users/<handle>` at sign-up. Best effort: content writes call this again.
pub async fn ensure_user_branch(s: &AppState, handle: &str) -> anyhow::Result<()> {
    let readme = format!(
        "# {handle}'s Slop War creations\n\nRaces, units and bots by [{handle}](https://slop-war.com), \
         one immutable file per version:\n\n- `races/<id>/v<n>.json`\n- `units/<id>/v<n>.json`\n- `bots/<id>/v<n>.json`\n"
    );
    s.github.ensure_branch(&user_branch(handle), &readme).await
}
