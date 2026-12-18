// GraphQL API (`POST /graphql`, SDL at `GET /graphql`).
// Public reads (races, units, bots, leaderboard, replays) bypass Lambda completely and come
// directly from GitHub (`users/<handle>` and `ledger`). Only private account state and
// authenticated writes go through this GraphQL schema.

use std::collections::BTreeSet;
use std::time::Duration;

use async_graphql::{Context, EmptySubscription, Enum, ErrorExtensions, Object, Schema, SimpleObject};
use axum::http::StatusCode;
use serde_json::{Value, json};

use crate::app::Shared;
use crate::crypto;
use crate::db::{Taken, User, user_pk};
use crate::error::ApiError;
use crate::github::Write;
use crate::routes::auth::unsub_url;
use crate::routes::{ensure_user_branch, now_iso, user_branch};
use crate::validate;

const ATTEMPTS: u32 = 4;
/// Catalog of an owner's published bots and races, at the root of their branch (`CATALOG_FILE` in @slopwar/api).
const CATALOG_FILE: &str = "index.json";
const LEDGER: &str = "ledger";

pub type ApiSchema = Schema<QueryRoot, MutationRoot, EmptySubscription>;

/// Per-request auth headers extracted from HTTP and injected into the GraphQL context.
#[derive(Clone, Default)]
pub struct RequestAuth {
    pub bearer: Option<String>,
    pub worker_secret: Option<String>,
}

fn to_gql_error(err: ApiError) -> async_graphql::Error {
    let code = match err.status {
        StatusCode::BAD_REQUEST => "BAD_REQUEST",
        StatusCode::UNAUTHORIZED => "UNAUTHORIZED",
        StatusCode::FORBIDDEN => "FORBIDDEN",
        StatusCode::NOT_FOUND => "NOT_FOUND",
        StatusCode::CONFLICT => "CONFLICT",
        StatusCode::SERVICE_UNAVAILABLE => "SERVICE_UNAVAILABLE",
        _ => "INTERNAL_ERROR",
    };
    async_graphql::Error::new(err.message).extend_with(|_, e| {
        e.set("code", code);
        e.set("status", err.status.as_u16());
    })
}

type GqlResult<T> = async_graphql::Result<T>;

fn shared<'a>(ctx: &'a Context<'_>) -> GqlResult<&'a Shared> {
    ctx.data::<Shared>().map_err(|_| to_gql_error(ApiError::new(StatusCode::INTERNAL_SERVER_ERROR, "missing app state")))
}

fn require_user(ctx: &Context<'_>) -> GqlResult<String> {
    let s = shared(ctx)?;
    let auth = ctx.data::<RequestAuth>().map_err(|_| to_gql_error(ApiError::unauthorized("missing bearer token")))?;
    let token = auth.bearer.as_deref().ok_or_else(|| to_gql_error(ApiError::unauthorized("missing bearer token")))?;
    crypto::verify_jwt(&s.cfg.jwt_secret, token).ok_or_else(|| to_gql_error(ApiError::unauthorized("invalid or expired session")))
}

fn require_worker(ctx: &Context<'_>) -> GqlResult<()> {
    let s = shared(ctx)?;
    let given = ctx.data::<RequestAuth>().ok().and_then(|a| a.worker_secret.as_deref()).unwrap_or("");
    if crypto::ct_eq(given, &s.cfg.worker_secret) {
        Ok(())
    } else {
        Err(to_gql_error(ApiError::unauthorized("bad worker secret")))
    }
}

fn require_github(s: &Shared) -> GqlResult<()> {
    if s.github.enabled() {
        Ok(())
    } else {
        Err(to_gql_error(ApiError::unavailable("GitHub storage is not configured")))
    }
}

/// The catalog strings of a new bot or race version, or None for kinds the catalog doesn't list.
fn catalog_entry(dir: &str, bytes: &[u8], entry: Option<Value>) -> Result<Option<serde_json::Map<String, Value>>, String> {
    let short = |v: &Value| v.as_str().is_some_and(|s| !s.trim().is_empty() && s.len() <= 200);
    match dir {
        "races" => {
            let race: Value = serde_json::from_slice(bytes).map_err(|_| "a race is JSON".to_string())?;
            let name = race.get("name").filter(|v| short(v)).ok_or("a race needs a name")?;
            Ok(Some(serde_json::Map::from_iter([("name".to_string(), name.clone())])))
        }
        "bots" => {
            let Some(Value::Object(e)) = entry else { return Err("reload the page to publish: this page is from an older version of the game".into()) };
            if !e.get("name").is_some_and(short) {
                return Err("a bot needs a name".into());
            }
            let mut out = serde_json::Map::new();
            for (k, v) in e {
                if !["name", "desc", "race", "avatar", "color"].contains(&k.as_str()) || !(v.as_str().is_some_and(|s| s.len() <= 200)) {
                    return Err(format!("entry field '{k}' is not one of name, desc, race, avatar, color, or is too long"));
                }
                out.insert(k, v);
            }
            out.entry("desc").or_insert(json!(""));
            Ok(Some(out))
        }
        _ => Ok(None),
    }
}

/// Add or replace `entry` (by id) in the owner's index.json, the catalog the game lists content from.
async fn list_in_catalog(s: &Shared, branch: &str, dir: &str, entry: serde_json::Map<String, Value>, handle: &str) -> anyhow::Result<()> {
    let id = entry["id"].clone();
    for attempt in 0..ATTEMPTS {
        let file = s.github.read_file(branch, CATALOG_FILE).await?;
        let mut catalog: Value = match &file {
            Some((bytes, _)) => serde_json::from_slice(bytes)?,
            None => json!({ "bots": [], "races": [] }),
        };
        for k in ["bots", "races"] {
            if !catalog[k].is_array() {
                catalog[k] = json!([]);
            }
        }
        let list = catalog[dir].as_array_mut().expect("set above");
        match list.iter_mut().find(|e| e["id"] == id) {
            Some(e) => *e = Value::Object(entry.clone()),
            None => list.push(Value::Object(entry.clone())),
        }
        let bytes = [serde_json::to_vec_pretty(&catalog)?, b"\n".to_vec()].concat();
        let sha = file.as_ref().map(|(_, sha)| sha.as_str());
        match s.github.put_file(branch, CATALOG_FILE, &bytes, sha, "chore(catalog): update index", handle).await? {
            Write::Created => return Ok(()),
            Write::Exists | Write::Conflict => backoff(attempt).await,
        }
    }
    anyhow::bail!("the catalog kept changing, publish again")
}

async fn backoff(attempt: u32) {
    tokio::time::sleep(Duration::from_millis(150 * u64::from(attempt + 1))).await;
}

#[derive(Enum, Copy, Clone, Eq, PartialEq)]
pub enum DigestPref {
    #[graphql(name = "DAILY")]
    Daily,
    #[graphql(name = "OFF")]
    Off,
}

impl DigestPref {
    fn as_str(self) -> &'static str {
        match self {
            Self::Daily => "daily",
            Self::Off => "off",
        }
    }

    fn from_db(s: &str) -> Self {
        if s == "off" { Self::Off } else { Self::Daily }
    }
}

#[derive(Enum, Copy, Clone, Eq, PartialEq)]
pub enum CreationKind {
    #[graphql(name = "RACE")]
    Race,
    #[graphql(name = "UNIT")]
    Unit,
    #[graphql(name = "BOT")]
    Bot,
}

impl CreationKind {
    fn as_str(self) -> &'static str {
        match self {
            Self::Race => "race",
            Self::Unit => "unit",
            Self::Bot => "bot",
        }
    }
}

#[derive(Enum, Copy, Clone, Eq, PartialEq)]
pub enum ContentFormat {
    #[graphql(name = "TS")]
    Ts,
    #[graphql(name = "JSON")]
    Json,
}

#[derive(SimpleObject)]
pub struct AuthSession {
    pub token: String,
    pub handle: String,
}

#[derive(SimpleObject)]
pub struct AccountProfile {
    pub handle: String,
    pub email: String,
    pub email_verified: bool,
    pub digest_pref: DigestPref,
    pub github_linked: bool,
    pub has_password: bool,
    pub created_at: String,
}

impl From<User> for AccountProfile {
    fn from(u: User) -> Self {
        Self {
            handle: u.handle,
            email: u.email,
            email_verified: u.email_verified,
            digest_pref: DigestPref::from_db(&u.digest_pref),
            github_linked: u.github_id.is_some(),
            has_password: u.password_hash.is_some(),
            created_at: u.created_at,
        }
    }
}

#[derive(SimpleObject)]
pub struct PublishedCreation {
    pub kind: String,
    pub id: String,
    pub version: u32,
    pub branch: String,
    pub path: String,
    pub url: String,
}

#[derive(SimpleObject)]
pub struct QueuedChallenge {
    pub id: String,
    pub challenger: String,
    pub defender: String,
    pub challenger_entry: String,
    pub defender_entry: String,
    pub map: Option<String>,
    pub created_at: String,
}

#[derive(SimpleObject)]
pub struct DigestRecipient {
    pub handle: String,
    pub email: String,
    pub digest_pref: DigestPref,
    pub unsub_url: String,
}

pub struct QueryRoot;

#[Object]
impl QueryRoot {
    /// Health check.
    async fn health(&self) -> &'static str {
        "ok"
    }

    /// The signed-in player's private account info and email digest preference.
    async fn me(&self, ctx: &Context<'_>) -> GqlResult<AccountProfile> {
        let s = shared(ctx)?;
        let handle = require_user(ctx)?;
        let user = s
            .db
            .user(&handle)
            .await
            .map_err(|e| to_gql_error(ApiError::from(e)))?
            .ok_or_else(|| to_gql_error(ApiError::not_found("account not found")))?;
        Ok(user.into())
    }

    /// Internal GitHub Actions digest recipient lookup (`X-Worker-Secret` required).
    async fn worker_recipients(&self, ctx: &Context<'_>, handles: Vec<String>) -> GqlResult<Vec<DigestRecipient>> {
        let s = shared(ctx)?;
        require_worker(ctx)?;
        if handles.len() > 1000 {
            return Err(to_gql_error(ApiError::bad_request("at most 1000 handles per request")));
        }
        let clean: Vec<String> = handles.into_iter().filter(|h| validate::handle(h)).collect::<BTreeSet<_>>().into_iter().collect();
        let users = s.db.users(&clean).await.map_err(|e| to_gql_error(ApiError::from(e)))?;
        Ok(users
            .into_iter()
            .filter(|u| u.email_verified && u.digest_pref == "daily")
            .map(|u| DigestRecipient {
                unsub_url: unsub_url(s, &u.handle),
                handle: u.handle,
                email: u.email,
                digest_pref: DigestPref::from_db(&u.digest_pref),
            })
            .collect())
    }
}

pub struct MutationRoot;

#[Object]
impl MutationRoot {
    /// Register an email + password account and send a verification link via Resend.
    async fn register(&self, ctx: &Context<'_>, handle: String, email: String, password: String) -> GqlResult<AuthSession> {
        let s = shared(ctx)?;
        let handle = handle.trim().to_lowercase();
        let email = email.trim().to_lowercase();
        if !validate::handle(&handle) {
            return Err(to_gql_error(ApiError::bad_request("handle must be 3-32 lowercase letters, digits or single hyphens")));
        }
        if !validate::email(&email) {
            return Err(to_gql_error(ApiError::bad_request("invalid email")));
        }
        if !validate::password(&password) {
            return Err(to_gql_error(ApiError::bad_request("password must be 8-128 characters")));
        }

        let password_hash = tokio::task::spawn_blocking(move || crypto::hash_password(&password))
            .await
            .map_err(|e| to_gql_error(ApiError::from(e)))?
            .map_err(|e| to_gql_error(ApiError::from(e)))?;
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
        match s.db.create_user(&user).await.map_err(|e| to_gql_error(ApiError::from(e)))? {
            Ok(()) => {}
            Err(Taken::Email) => return Err(to_gql_error(ApiError::conflict("email is already registered"))),
            Err(_) => return Err(to_gql_error(ApiError::conflict("handle is taken"))),
        }

        if let Err(e) = ensure_user_branch(s, &handle).await {
            tracing::warn!("could not create branch for {handle}: {e:#}");
        }
        let link = format!("{}/auth/verify?handle={handle}&token={verify_token}", s.cfg.api_url);
        if let Err(e) = s.mail.send_verification(&email, &handle, &link).await {
            tracing::warn!("could not send verification email to {handle}: {e:#}");
        }

        let token = crypto::issue_jwt(&s.cfg.jwt_secret, &handle).map_err(|e| to_gql_error(ApiError::from(e)))?;
        Ok(AuthSession { token, handle })
    }

    /// Sign in with handle or email + password.
    async fn login(&self, ctx: &Context<'_>, login: String, password: String) -> GqlResult<AuthSession> {
        let s = shared(ctx)?;
        let login = login.trim().to_lowercase();
        let handle = if login.contains('@') {
            s.db.handle_for_email(&login).await.map_err(|e| to_gql_error(ApiError::from(e)))?
        } else {
            Some(login).filter(|h| validate::handle(h))
        };
        let user = match &handle {
            Some(h) => s.db.user(h).await.map_err(|e| to_gql_error(ApiError::from(e)))?,
            None => None,
        };
        let phc = user.as_ref().and_then(|u| u.password_hash.clone());
        let ok = tokio::task::spawn_blocking(move || match phc {
            Some(phc) => crypto::verify_password(&password, &phc),
            None => {
                crypto::verify_password(&password, crypto::dummy_hash());
                false
            }
        })
        .await
        .map_err(|e| to_gql_error(ApiError::from(e)))?;
        let Some(user) = user.filter(|_| ok) else {
            return Err(to_gql_error(ApiError::unauthorized("wrong login or password")));
        };
        let token = crypto::issue_jwt(&s.cfg.jwt_secret, &user.handle).map_err(|e| to_gql_error(ApiError::from(e)))?;
        Ok(AuthSession { token, handle: user.handle })
    }

    /// Update the signed-in player's daily battle digest email preference.
    async fn update_me(&self, ctx: &Context<'_>, digest_pref: DigestPref) -> GqlResult<AccountProfile> {
        let s = shared(ctx)?;
        let handle = require_user(ctx)?;
        s.db.set_digest_pref(&handle, digest_pref.as_str()).await.map_err(|e| to_gql_error(ApiError::from(e)))?;
        let user = s
            .db
            .user(&handle)
            .await
            .map_err(|e| to_gql_error(ApiError::from(e)))?
            .ok_or_else(|| to_gql_error(ApiError::not_found("account not found")))?;
        Ok(user.into())
    }

    /// Publish an immutable version (`v<n>.ts` or `v<n>.json`) to the caller's `users/<handle>` GitHub branch
    /// and list it in their index.json: a bot's `entry` holds its catalog strings, a race's name comes from its content.
    async fn publish_creation(
        &self,
        ctx: &Context<'_>,
        kind: CreationKind,
        id: String,
        content: String,
        format: ContentFormat,
        entry: Option<async_graphql::Json<Value>>,
    ) -> GqlResult<PublishedCreation> {
        let s = shared(ctx)?;
        let handle = require_user(ctx)?;
        require_github(s)?;
        let dir = validate::kind_dir(kind.as_str()).ok_or_else(|| to_gql_error(ApiError::not_found("kind must be race, unit or bot")))?;
        if !validate::creation_id(&id) {
            return Err(to_gql_error(ApiError::bad_request("id must be 1-40 lowercase letters, digits or single hyphens")));
        }
        let (ext, bytes) = match format {
            ContentFormat::Json => {
                let value: Value =
                    serde_json::from_str(&content).map_err(|e| to_gql_error(ApiError::bad_request(format!("invalid JSON: {e}"))))?;
                if !value.is_object() {
                    return Err(to_gql_error(ApiError::bad_request("a creation must be a JSON object")));
                }
                ("json", serde_json::to_vec_pretty(&value).map_err(|e| to_gql_error(ApiError::from(e)))?)
            }
            ContentFormat::Ts => ("ts", content.into_bytes()),
        };
        if bytes.iter().all(u8::is_ascii_whitespace) {
            return Err(to_gql_error(ApiError::bad_request("empty creation")));
        }
        let listed = catalog_entry(dir, &bytes, entry.map(|e| e.0)).map_err(|e| to_gql_error(ApiError::bad_request(e)))?;

        let branch = user_branch(&handle);
        ensure_user_branch(s, &handle).await.map_err(|e| to_gql_error(ApiError::from(e)))?;
        let folder = format!("{dir}/{id}");
        for attempt in 0..ATTEMPTS {
            let files = s.github.list_dir(&branch, &folder).await.map_err(|e| to_gql_error(ApiError::from(e)))?;
            let version = files.iter().filter_map(|f| validate::version_of(f)).max().unwrap_or(0) + 1;
            let path = format!("{folder}/v{version}.{ext}");
            match s
                .github
                .create_file(&branch, &path, &bytes, &format!("{dir}/{id}: v{version}"), &handle)
                .await
                .map_err(|e| to_gql_error(ApiError::from(e)))?
            {
                Write::Created => {
                    if let Some(mut e) = listed {
                        e.insert("id".into(), json!(id));
                        e.insert("version".into(), json!(version));
                        list_in_catalog(s, &branch, dir, e, &handle).await.map_err(|e| to_gql_error(ApiError::from(e)))?;
                    }
                    let url = format!("https://raw.githubusercontent.com/{}/refs/heads/{branch}/{path}", s.github.repo());
                    return Ok(PublishedCreation { kind: dir.to_string(), id, version, branch, path, url });
                }
                Write::Exists | Write::Conflict => backoff(attempt).await,
            }
        }
        Err(to_gql_error(ApiError::conflict("too many concurrent writes, try again")))
    }

    /// Queue an async arena challenge onto `ledger:queue/challenges/<ulid>.json`.
    async fn create_challenge(
        &self,
        ctx: &Context<'_>,
        defender: String,
        entry: String,
        defender_entry: String,
        map: Option<String>,
    ) -> GqlResult<QueuedChallenge> {
        let s = shared(ctx)?;
        let handle = require_user(ctx)?;
        require_github(s)?;
        let defender = defender.trim().to_lowercase();
        if !validate::entry_ref(&entry) || !validate::entry_ref(&defender_entry) {
            return Err(to_gql_error(ApiError::bad_request("entries look like bots/<id> or bots/<id>/v<n> (also races/, units/)")));
        }
        if map.as_deref().is_some_and(|m| !validate::creation_id(m)) {
            return Err(to_gql_error(ApiError::bad_request("invalid map id")));
        }
        if defender == handle {
            return Err(to_gql_error(ApiError::bad_request("you can't challenge yourself")));
        }
        let me = s
            .db
            .user(&handle)
            .await
            .map_err(|e| to_gql_error(ApiError::from(e)))?
            .ok_or_else(|| to_gql_error(ApiError::not_found("account not found")))?;
        if !me.email_verified {
            return Err(to_gql_error(ApiError::forbidden("verify your email before challenging other players")));
        }
        if !validate::handle(&defender) || s.db.user(&defender).await.map_err(|e| to_gql_error(ApiError::from(e)))?.is_none() {
            return Err(to_gql_error(ApiError::not_found("no such player")));
        }

        let id = ulid::Ulid::generate().to_string();
        let created_at = now_iso();
        let challenge = json!({
            "id": id,
            "challenger": handle,
            "defender": defender,
            "challenger_entry": entry,
            "defender_entry": defender_entry,
            "map": map,
            "created_at": created_at,
        });
        let content = serde_json::to_vec_pretty(&challenge).map_err(|e| to_gql_error(ApiError::from(e)))?;
        let path = format!("queue/challenges/{id}.json");
        s.github
            .ensure_branch(
                LEDGER,
                "# Slop War ledger\n\nMatch queue, results, registry and leaderboard. Written by the API and GitHub Actions.\n",
            )
            .await
            .map_err(|e| to_gql_error(ApiError::from(e)))?;
        for attempt in 0..ATTEMPTS {
            match s
                .github
                .create_file(LEDGER, &path, &content, &format!("challenge: {handle} vs {defender}"), &handle)
                .await
                .map_err(|e| to_gql_error(ApiError::from(e)))?
            {
                Write::Created => {
                    return Ok(QueuedChallenge {
                        id,
                        challenger: handle,
                        defender,
                        challenger_entry: entry,
                        defender_entry,
                        map,
                        created_at,
                    });
                }
                Write::Exists => return Err(to_gql_error(ApiError::conflict("duplicate challenge id"))),
                Write::Conflict => backoff(attempt).await,
            }
        }
        Err(to_gql_error(ApiError::conflict("the match queue is busy, try again")))
    }

    /// Dispatch `.github/workflows/daily.yml` on `main`.
    /// Called by AWS EventBridge Scheduler with `X-Worker-Secret`.
    async fn trigger_daily(&self, ctx: &Context<'_>) -> GqlResult<bool> {
        require_worker(ctx)?;
        let s = shared(ctx)?;
        require_github(s)?;
        s.github.dispatch_workflow("daily.yml", "main").await.map_err(|e| {
            tracing::error!(error = %e, "daily workflow dispatch failed");
            to_gql_error(ApiError::new(StatusCode::BAD_GATEWAY, format!("failed to dispatch daily workflow: {e}")))
        })?;
        Ok(true)
    }
}

pub fn build_schema(state: Shared) -> ApiSchema {
    Schema::build(QueryRoot, MutationRoot, EmptySubscription).data(state).finish()
}
