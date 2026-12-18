// Public storage on GitHub: orphan branches (`users/<handle>`, `ledger`) written through the
// REST API with a server-side token. Callers only ever pass validated slugs.

use anyhow::{Context, bail};
use base64::Engine;
use base64::engine::general_purpose::STANDARD;
use reqwest::{Method, RequestBuilder, StatusCode};
use serde::Deserialize;
use serde_json::json;

const API: &str = "https://api.github.com";

#[derive(Debug, PartialEq)]
pub enum Write {
    Created,
    /// The path already exists (someone else took this version number).
    Exists,
    /// The branch moved under us (concurrent commit); retry.
    Conflict,
}

#[derive(Clone)]
pub struct GitHub {
    http: reqwest::Client,
    token: Option<String>,
    repo: String,
}

impl GitHub {
    pub fn new(http: reqwest::Client, token: Option<String>, repo: String) -> Self {
        Self { http, token, repo }
    }

    pub fn enabled(&self) -> bool {
        self.token.is_some()
    }

    pub fn repo(&self) -> &str {
        &self.repo
    }

    fn req(&self, method: Method, path: &str) -> anyhow::Result<RequestBuilder> {
        let token = self.token.as_deref().context("GITHUB_TOKEN is not configured")?;
        Ok(self
            .http
            .request(method, format!("{API}/repos/{}/{path}", self.repo))
            .bearer_auth(token)
            .header("Accept", "application/vnd.github+json")
            .header("X-GitHub-Api-Version", "2022-11-28"))
    }

    /// Create `branch` as an orphan branch (one commit with a README) unless it exists.
    pub async fn ensure_branch(&self, branch: &str, readme: &str) -> anyhow::Result<()> {
        let res = self.req(Method::GET, &format!("git/ref/heads/{branch}"))?.send().await?;
        match res.status() {
            // GitHub returns a JSON array of prefix-matching refs (still 200) if `branch` doesn't
            // exist yet but another branch shares its prefix (e.g. `users/al` vs `users/alice`).
            StatusCode::OK => {
                let body: serde_json::Value = res.json().await?;
                if body.get("ref").and_then(|v| v.as_str()) == Some(format!("refs/heads/{branch}").as_str()) {
                    return Ok(());
                }
            }
            StatusCode::NOT_FOUND => {}
            s => bail!("GitHub ref lookup for {branch}: {s} {}", res.text().await.unwrap_or_default()),
        }
        #[derive(Deserialize)]
        struct Sha {
            sha: String,
        }
        let tree: Sha = self
            .req(Method::POST, "git/trees")?
            .json(&json!({ "tree": [{ "path": "README.md", "mode": "100644", "type": "blob", "content": readme }] }))
            .send()
            .await?
            .error_for_status()?
            .json()
            .await?;
        let commit: Sha = self
            .req(Method::POST, "git/commits")?
            .json(&json!({ "message": format!("Create {branch}"), "tree": tree.sha, "parents": [] }))
            .send()
            .await?
            .error_for_status()?
            .json()
            .await?;
        let res = self
            .req(Method::POST, "git/refs")?
            .json(&json!({ "ref": format!("refs/heads/{branch}"), "sha": commit.sha }))
            .send()
            .await?;
        match res.status() {
            // 422 = created concurrently by another request: fine
            StatusCode::CREATED | StatusCode::UNPROCESSABLE_ENTITY => Ok(()),
            s => bail!("GitHub create ref {branch}: {s} {}", res.text().await.unwrap_or_default()),
        }
    }

    /// File names in a directory of `branch` (empty if the directory doesn't exist).
    pub async fn list_dir(&self, branch: &str, dir: &str) -> anyhow::Result<Vec<String>> {
        let res = self.req(Method::GET, &format!("contents/{dir}"))?.query(&[("ref", branch)]).send().await?;
        if res.status() == StatusCode::NOT_FOUND {
            return Ok(vec![]);
        }
        #[derive(Deserialize)]
        struct Entry {
            name: String,
        }
        let entries: Vec<Entry> = res.error_for_status()?.json().await?;
        Ok(entries.into_iter().map(|e| e.name).collect())
    }

    /// Create a new file on `branch` (never overwrites).
    pub async fn create_file(&self, branch: &str, path: &str, content: &[u8], message: &str, author: &str) -> anyhow::Result<Write> {
        self.put_file(branch, path, content, None, message, author).await
    }

    /// A file on `branch` and its blob sha, or None if it doesn't exist.
    pub async fn read_file(&self, branch: &str, path: &str) -> anyhow::Result<Option<(Vec<u8>, String)>> {
        let res = self.req(Method::GET, &format!("contents/{path}"))?.query(&[("ref", branch)]).send().await?;
        if res.status() == StatusCode::NOT_FOUND {
            return Ok(None);
        }
        #[derive(Deserialize)]
        struct File {
            content: String,
            sha: String,
        }
        let f: File = res.error_for_status()?.json().await?;
        Ok(Some((STANDARD.decode(f.content.replace('\n', ""))?, f.sha)))
    }

    /// Write `path` on `branch`: a new file without `sha`, or replace the version `sha` names.
    pub async fn put_file(&self, branch: &str, path: &str, content: &[u8], sha: Option<&str>, message: &str, author: &str) -> anyhow::Result<Write> {
        let mut body = json!({
            "message": message,
            "content": STANDARD.encode(content),
            "branch": branch,
            "author": { "name": author, "email": format!("{author}@users.slop-war.com") },
        });
        if let Some(sha) = sha {
            body["sha"] = json!(sha);
        }
        let res = self.req(Method::PUT, &format!("contents/{path}"))?.json(&body).send().await?;
        let status = res.status();
        match status {
            StatusCode::CREATED | StatusCode::OK => Ok(Write::Created),
            StatusCode::CONFLICT => Ok(Write::Conflict),
            StatusCode::UNPROCESSABLE_ENTITY => {
                let body = res.text().await.unwrap_or_default();
                // a stale or missing `sha` is rejected with a message about `sha`
                if body.contains("sha") { Ok(Write::Exists) } else { bail!("GitHub write {path}: {status} {body}") }
            }
            _ => bail!("GitHub write {path}: {status} {}", res.text().await.unwrap_or_default()),
        }
    }

    /// Trigger a GitHub Actions `workflow_dispatch` event on `git_ref`.
    pub async fn dispatch_workflow(&self, workflow: &str, git_ref: &str) -> anyhow::Result<()> {
        let res = self
            .req(Method::POST, &format!("actions/workflows/{workflow}/dispatches"))?
            .json(&json!({ "ref": git_ref }))
            .send()
            .await?;
        let status = res.status();
        if status.is_success() {
            Ok(())
        } else {
            bail!("GitHub dispatch {workflow}@{git_ref}: {status} {}", res.text().await.unwrap_or_default())
        }
    }
}
