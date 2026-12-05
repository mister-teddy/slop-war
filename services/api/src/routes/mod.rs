pub mod auth;
pub mod oauth;

use crate::app::AppState;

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
         one immutable file per version:\n\n- `races/<id>/v<n>.ts`\n- `units/<id>/v<n>.ts`\n- `bots/<id>/v<n>.ts`\n"
    );
    s.github.ensure_branch(&user_branch(handle), &readme).await
}
