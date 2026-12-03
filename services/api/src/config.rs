// Runtime configuration, read once from the environment.

use anyhow::{Context, bail};

#[derive(Clone)]
pub struct Config {
    /// DynamoDB table holding private auth & email data.
    pub table: String,
    /// HS256 key for session JWTs and HMAC unsubscribe tokens (>= 32 bytes).
    pub jwt_secret: Vec<u8>,
    /// Shared secret GitHub Actions sends in `X-Worker-Secret`.
    pub worker_secret: String,
    /// Public SPA origin, e.g. https://slop-war.com (no trailing slash).
    pub frontend_url: String,
    /// Public base URL of this API (Lambda Function URL), used in email links and OAuth.
    pub api_url: String,
    /// `owner/repo` whose `users/*` and `ledger` branches hold public content.
    pub github_repo: String,
    /// Token with `contents: write` on `github_repo`. Unset = GitHub writes disabled (dev).
    pub github_token: Option<String>,
    pub github_client_id: Option<String>,
    pub github_client_secret: Option<String>,
    /// Unset = emails are logged instead of sent (dev).
    pub resend_api_key: Option<String>,
    pub email_from: String,
    /// Set for DynamoDB Local; the table is then created on startup if missing.
    pub dynamodb_endpoint: Option<String>,
}

fn opt(key: &str) -> Option<String> {
    std::env::var(key).ok().filter(|v| !v.trim().is_empty())
}

fn or(key: &str, default: &str) -> String {
    opt(key).unwrap_or_else(|| default.to_string())
}

impl Config {
    pub fn from_env() -> anyhow::Result<Self> {
        let jwt_secret = opt("JWT_SECRET").context("JWT_SECRET is required")?;
        if jwt_secret.len() < 32 {
            bail!("JWT_SECRET must be at least 32 bytes");
        }
        let worker_secret = opt("WORKER_SECRET").context("WORKER_SECRET is required")?;
        if worker_secret.len() < 32 {
            bail!("WORKER_SECRET must be at least 32 bytes");
        }
        let port = or("PORT", "3000");
        Ok(Self {
            table: or("TABLE_NAME", "slop-war"),
            jwt_secret: jwt_secret.into_bytes(),
            worker_secret,
            frontend_url: or("FRONTEND_URL", "https://slop-war.com").trim_end_matches('/').to_string(),
            api_url: or("API_URL", &format!("http://localhost:{port}")).trim_end_matches('/').to_string(),
            github_repo: or("GITHUB_REPO", "mister-teddy/slop-war"),
            github_token: opt("GITHUB_TOKEN"),
            github_client_id: opt("GITHUB_CLIENT_ID"),
            github_client_secret: opt("GITHUB_CLIENT_SECRET"),
            resend_api_key: opt("RESEND_API_KEY"),
            email_from: or("EMAIL_FROM", "Slop War <noreply@slop-war.com>"),
            dynamodb_endpoint: opt("DYNAMODB_ENDPOINT"),
        })
    }
}
