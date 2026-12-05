//! Slop War API: auth & email in DynamoDB, public content on GitHub branches.
//! Runs on AWS Lambda (Function URL) when `AWS_LAMBDA_RUNTIME_API` is set, else on `PORT`.

mod app;
mod config;
mod crypto;
mod db;
mod email;
mod error;
mod github;
mod graphql;
mod routes;
mod validate;

use tracing_subscriber::EnvFilter;

#[tokio::main]
async fn main() -> Result<(), lambda_http::Error> {
    let on_lambda = std::env::var("AWS_LAMBDA_RUNTIME_API").is_ok();
    let fmt = tracing_subscriber::fmt().with_env_filter(EnvFilter::try_from_default_env().unwrap_or_else(|_| EnvFilter::new("info")));
    // CloudWatch already timestamps every line
    if on_lambda { fmt.without_time().with_ansi(false).init() } else { fmt.init() }

    let state = app::AppState::new(config::Config::from_env()?).await?;
    let router = app::router(state);

    if on_lambda {
        lambda_http::run(router).await
    } else {
        let port: u16 = std::env::var("PORT").ok().and_then(|p| p.parse().ok()).unwrap_or(3000);
        let listener = tokio::net::TcpListener::bind(("0.0.0.0", port)).await?;
        tracing::info!("listening on http://localhost:{port}");
        axum::serve(listener, router).await?;
        Ok(())
    }
}
