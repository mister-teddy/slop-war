// Shared state and the router (identical locally and on Lambda).
// All API calls go through `POST /graphql` (SDL at `GET /graphql`); only HTTP browser
// redirect callbacks (GitHub OAuth, email verification, RFC-8058 unsubscribe) and `/health`
// live at separate paths.

use std::sync::Arc;

use async_graphql_axum::{GraphQLRequest, GraphQLResponse};
use axum::Router;
use axum::extract::{DefaultBodyLimit, State};
use axum::http::{HeaderMap, HeaderName, HeaderValue, Method, header};
use axum::response::IntoResponse;
use axum::routing::get;
use tower_http::cors::{AllowOrigin, CorsLayer};

use crate::config::Config;
use crate::db::Db;
use crate::email::Mailer;
use crate::github::GitHub;
use crate::graphql::{ApiSchema, RequestAuth, build_schema};
use crate::routes;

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

async fn graphql_handler(State(schema): State<ApiSchema>, headers: HeaderMap, req: GraphQLRequest) -> GraphQLResponse {
    let bearer = headers
        .get(header::AUTHORIZATION)
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.strip_prefix("Bearer "))
        .map(str::to_owned);
    let worker_secret = headers.get("x-worker-secret").and_then(|v| v.to_str().ok()).map(str::to_owned);
    schema.execute(req.into_inner().data(RequestAuth { bearer, worker_secret })).await.into()
}

async fn graphql_sdl(State(schema): State<ApiSchema>) -> impl IntoResponse {
    ([(header::CONTENT_TYPE, "text/plain; charset=utf-8")], schema.sdl())
}

pub fn router(state: Shared) -> Router {
    let origins: Vec<HeaderValue> = [state.cfg.frontend_url.as_str(), "http://localhost:5173"]
        .iter()
        .filter_map(|o| o.parse().ok())
        .collect();
    let cors = CorsLayer::new()
        .allow_origin(AllowOrigin::list(origins))
        .allow_methods([Method::GET, Method::POST])
        .allow_headers([
            header::AUTHORIZATION,
            header::CONTENT_TYPE,
            HeaderName::from_static("x-worker-secret"),
        ])
        .max_age(std::time::Duration::from_secs(86400));

    let schema = build_schema(state.clone());
    let gql = Router::new()
        .route("/graphql", get(graphql_sdl).post(graphql_handler))
        .with_state(schema);

    Router::new()
        .route("/health", get(|| async { "ok" }))
        .route("/auth/verify", get(routes::auth::verify))
        .route("/auth/github", get(routes::oauth::start))
        .route("/auth/github/callback", get(routes::oauth::callback))
        .route("/unsub", get(routes::auth::unsub).post(routes::auth::unsub))
        .with_state(state)
        .merge(gql)
        .layer(DefaultBodyLimit::max(256 * 1024))
        .layer(cors)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::crypto;
    use reqwest::StatusCode;
    use serde_json::{Value, json};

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

    async fn gql(client: &reqwest::Client, base: &str, query: &str, token: Option<&str>, worker: Option<&str>) -> Value {
        let mut req = client.post(format!("{base}/graphql")).json(&json!({ "query": query }));
        if let Some(t) = token {
            req = req.bearer_auth(t);
        }
        if let Some(w) = worker {
            req = req.header("x-worker-secret", w);
        }
        let res = req.send().await.unwrap();
        assert_eq!(res.status(), StatusCode::OK);
        res.json().await.unwrap()
    }

    #[tokio::test]
    async fn graphql_health_cors_sdl_and_auth_guards() {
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

        // GET /graphql returns valid GraphQL SDL (usable by genql / editors / MCP)
        let sdl = client.get(format!("{base}/graphql")).send().await.unwrap().text().await.unwrap();
        assert!(sdl.contains("type QueryRoot"));
        assert!(sdl.contains("publishCreation("));
        assert!(sdl.contains("createChallenge("));

        // GraphQL health query
        let body = gql(&client, &base, "{ health }", None, None).await;
        assert_eq!(body["data"]["health"], "ok");

        // me requires valid bearer JWT
        let body = gql(&client, &base, "{ me { handle } }", None, None).await;
        assert_eq!(body["errors"][0]["extensions"]["code"], "UNAUTHORIZED");

        // register rejects bad handle before touching DB
        let body = gql(
            &client,
            &base,
            r#"mutation { register(handle: "BAD!", email: "a@b.co", password: "longpassword") { token } }"#,
            None,
            None,
        )
        .await;
        assert_eq!(body["errors"][0]["extensions"]["code"], "BAD_REQUEST");

        // publishCreation rejects unauthenticated with UNAUTHORIZED, disabled GitHub with SERVICE_UNAVAILABLE
        let body = gql(
            &client,
            &base,
            r#"mutation { publishCreation(kind: RACE, id: "birds", content: "{}", format: JSON) { version } }"#,
            None,
            None,
        )
        .await;
        assert_eq!(body["errors"][0]["extensions"]["code"], "UNAUTHORIZED");

        let jwt = crypto::issue_jwt(&state.cfg.jwt_secret, "alice").unwrap();
        let body = gql(
            &client,
            &base,
            r#"mutation { publishCreation(kind: RACE, id: "birds", content: "{}", format: JSON) { version } }"#,
            Some(&jwt),
            None,
        )
        .await;
        assert_eq!(body["errors"][0]["extensions"]["code"], "SERVICE_UNAVAILABLE");

        // workerRecipients rejects wrong secret
        let body = gql(&client, &base, r#"{ workerRecipients(handles: ["alice"]) { email } }"#, None, Some("wrong")).await;
        assert_eq!(body["errors"][0]["extensions"]["code"], "UNAUTHORIZED");

        // triggerDaily rejects missing/wrong worker secret, and returns SERVICE_UNAVAILABLE without GITHUB_TOKEN
        let body = gql(&client, &base, "mutation { triggerDaily }", None, Some("wrong")).await;
        assert_eq!(body["errors"][0]["extensions"]["code"], "UNAUTHORIZED");
        let body = gql(&client, &base, "mutation { triggerDaily }", None, Some(&state.cfg.worker_secret)).await;
        assert_eq!(body["errors"][0]["extensions"]["code"], "SERVICE_UNAVAILABLE");

        // EventBridge Scheduler Function URL v2 payload parses cleanly via lambda_http
        let event = json!({
            "version": "2.0",
            "routeKey": "$default",
            "rawPath": "/graphql",
            "rawQueryString": "",
            "headers": {
                "content-type": "application/json",
                "x-worker-secret": state.cfg.worker_secret
            },
            "requestContext": {
                "http": {
                    "method": "POST",
                    "path": "/graphql",
                    "protocol": "HTTP/1.1",
                    "sourceIp": "127.0.0.1",
                    "userAgent": "eventbridge-scheduler"
                }
            },
            "body": "{\"query\":\"mutation{triggerDaily}\"}",
            "isBase64Encoded": false
        });
        let parsed = lambda_http::request::from_str(&event.to_string()).unwrap();
        assert_eq!(parsed.method(), Method::POST);
        assert_eq!(parsed.uri().path(), "/graphql");
        assert_eq!(parsed.headers().get("x-worker-secret").unwrap(), state.cfg.worker_secret.as_str());

        // Legacy REST endpoints are gone (404)
        let res = client.get(format!("{base}/me")).send().await.unwrap();
        assert_eq!(res.status(), StatusCode::NOT_FOUND);

        // /unsub rejects bad token
        let res = client.get(format!("{base}/unsub?handle=alice&token=nope")).send().await.unwrap();
        assert_eq!(res.status(), StatusCode::BAD_REQUEST);
    }
}
