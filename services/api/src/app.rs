// Shared state, the session extractor and the router (identical locally and on Lambda).

use std::sync::Arc;

use axum::extract::{DefaultBodyLimit, FromRequestParts};
use axum::http::request::Parts;
use axum::http::{HeaderValue, Method, header};
use axum::routing::{get, post, put};
use axum::Router;
use tower_http::cors::{AllowOrigin, CorsLayer};

use crate::config::Config;
use crate::db::Db;
use crate::email::Mailer;
use crate::error::ApiError;
use crate::github::GitHub;
use crate::{crypto, routes};

pub struct AppState {
    pub cfg: Config,
    pub db: Db,
    pub github: GitHub,
    pub mail: Mailer,
    pub http: reqwest::Client,
}

pub type Shared = Arc<AppState>;

impl AppState {
    pub async fn new(cfg: Config) -> anyhow::Result<Shared> {
        let mut aws = aws_config::from_env();
        if let Some(endpoint) = &cfg.dynamodb_endpoint {
            aws = aws.endpoint_url(endpoint);
        }
        let db = Db::new(aws_sdk_dynamodb::Client::new(&aws.load().await), cfg.table.clone());
        if cfg.dynamodb_endpoint.is_some() {
            db.ensure_table().await?;
        }
        let http = reqwest::Client::builder()
            .user_agent("slop-war-api")
            .timeout(std::time::Duration::from_secs(10))
            .build()?;
        Ok(Arc::new(Self {
            github: GitHub::new(http.clone(), cfg.github_token.clone(), cfg.github_repo.clone()),
            mail: Mailer::new(http.clone(), cfg.resend_api_key.clone(), cfg.email_from.clone()),
            db,
            http,
            cfg,
        }))
    }
}

/// The handle of the signed-in player (`Authorization: Bearer <jwt>`).
pub struct AuthUser(pub String);

impl FromRequestParts<Shared> for AuthUser {
    type Rejection = ApiError;

    async fn from_request_parts(parts: &mut Parts, state: &Shared) -> Result<Self, ApiError> {
        let token = parts
            .headers
            .get(header::AUTHORIZATION)
            .and_then(|v| v.to_str().ok())
            .and_then(|v| v.strip_prefix("Bearer "))
            .ok_or_else(|| ApiError::unauthorized("missing bearer token"))?;
        crypto::verify_jwt(&state.cfg.jwt_secret, token)
            .map(AuthUser)
            .ok_or_else(|| ApiError::unauthorized("invalid or expired session"))
    }
}

pub fn router(state: Shared) -> Router {
    let origins: Vec<HeaderValue> = [state.cfg.frontend_url.as_str(), "http://localhost:5173"]
        .iter()
        .filter_map(|o| o.parse().ok())
        .collect();
    let cors = CorsLayer::new()
        .allow_origin(AllowOrigin::list(origins))
        .allow_methods([Method::GET, Method::POST, Method::PUT, Method::PATCH])
        .allow_headers([header::AUTHORIZATION, header::CONTENT_TYPE])
        .max_age(std::time::Duration::from_secs(86400));

    Router::new()
        .route("/health", get(|| async { "ok" }))
        .route("/auth/register", post(routes::auth::register))
        .route("/auth/login", post(routes::auth::login))
        .route("/auth/verify", get(routes::auth::verify))
        .route("/auth/github", get(routes::oauth::start))
        .route("/auth/github/callback", get(routes::oauth::callback))
        .route("/unsub", get(routes::auth::unsub).post(routes::auth::unsub))
        .route("/me", get(routes::me::get).patch(routes::me::update))
        .route("/creations/{kind}/{id}", put(routes::content::put_creation))
        .route("/challenges", post(routes::content::create_challenge))
        .route("/worker/recipients", post(routes::worker::recipients))
        .layer(DefaultBodyLimit::max(256 * 1024))
        .layer(cors)
        .with_state(state)
}

#[cfg(test)]
mod tests {
    use super::*;
    use reqwest::StatusCode;
    use serde_json::json;

    async fn spawn_test_server() -> (String, Shared) {
        let cfg = Config {
            table: "slop-war-test".into(),
            jwt_secret: b"0123456789abcdef0123456789abcdef".to_vec(),
            worker_secret: "abcdef0123456789abcdef0123456789".into(),
            frontend_url: "https://slop-war.com".into(),
            api_url: "http://localhost:3000".into(),
            github_repo: "mister-teddy/slop-war".into(),
            github_token: None,
            github_client_id: None,
            github_client_secret: None,
            resend_api_key: None,
            email_from: "Slop War <noreply@slop-war.com>".into(),
            dynamodb_endpoint: None,
        };
        let ddb_cfg = aws_sdk_dynamodb::Config::builder()
            .behavior_version_latest()
            .region(aws_sdk_dynamodb::config::Region::new("us-east-1"))
            .endpoint_url("http://127.0.0.1:1")
            .build();
        let http = reqwest::Client::new();
        let state = Arc::new(AppState {
            github: GitHub::new(http.clone(), None, cfg.github_repo.clone()),
            mail: Mailer::new(http.clone(), None, cfg.email_from.clone()),
            db: Db::new(aws_sdk_dynamodb::Client::from_conf(ddb_cfg), cfg.table.clone()),
            http,
            cfg,
        });
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap();
        let app = router(state.clone());
        tokio::spawn(async move {
            axum::serve(listener, app).await.unwrap();
        });
        (format!("http://{addr}"), state)
    }

    #[tokio::test]
    async fn health_cors_and_auth_guards() {
        let (base, state) = spawn_test_server().await;
        let client = reqwest::Client::new();

        // /health + CORS header for slop-war.com
        let res = client
            .get(format!("{base}/health"))
            .header("Origin", "https://slop-war.com")
            .send()
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::OK);
        assert_eq!(res.headers().get("access-control-allow-origin").unwrap(), "https://slop-war.com");
        assert_eq!(res.text().await.unwrap(), "ok");

        // /me requires valid bearer JWT
        let res = client.get(format!("{base}/me")).send().await.unwrap();
        assert_eq!(res.status(), StatusCode::UNAUTHORIZED);

        // /auth/register rejects bad handle before touching DB
        let res = client
            .post(format!("{base}/auth/register"))
            .json(&json!({ "handle": "BAD!", "email": "a@b.co", "password": "longpassword" }))
            .send()
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::BAD_REQUEST);

        // /creations rejects missing token with 401 and disabled GitHub with 503 when authed
        let jwt = crypto::issue_jwt(&state.cfg.jwt_secret, "alice").unwrap();
        let res = client
            .put(format!("{base}/creations/race/birds"))
            .bearer_auth(&jwt)
            .json(&json!({ "name": "Birds" }))
            .send()
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::SERVICE_UNAVAILABLE);

        // /worker/recipients rejects wrong secret
        let res = client
            .post(format!("{base}/worker/recipients"))
            .header("x-worker-secret", "wrong")
            .json(&json!({ "handles": ["alice"] }))
            .send()
            .await
            .unwrap();
        assert_eq!(res.status(), StatusCode::UNAUTHORIZED);

        // /unsub rejects bad token
        let res = client.get(format!("{base}/unsub?handle=alice&token=nope")).send().await.unwrap();
        assert_eq!(res.status(), StatusCode::BAD_REQUEST);
    }
}

