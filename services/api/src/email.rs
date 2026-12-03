// Transactional email through Resend. Without RESEND_API_KEY, emails are logged (dev).
// Batched digests are sent by GitHub Actions, not here.

use serde_json::json;

#[derive(Clone)]
pub struct Mailer {
    http: reqwest::Client,
    api_key: Option<String>,
    from: String,
}

impl Mailer {
    pub fn new(http: reqwest::Client, api_key: Option<String>, from: String) -> Self {
        Self { http, api_key, from }
    }

    pub async fn send(&self, to: &str, subject: &str, text: &str, html: &str) -> anyhow::Result<()> {
        let Some(key) = &self.api_key else {
            tracing::info!("email (RESEND_API_KEY unset) to={to} subject={subject:?}\n{text}");
            return Ok(());
        };
        let res = self
            .http
            .post("https://api.resend.com/emails")
            .bearer_auth(key)
            .json(&json!({ "from": self.from, "to": [to], "subject": subject, "text": text, "html": html }))
            .send()
            .await?;
        if !res.status().is_success() {
            anyhow::bail!("Resend: {} {}", res.status(), res.text().await.unwrap_or_default());
        }
        Ok(())
    }

    pub async fn send_verification(&self, to: &str, handle: &str, link: &str) -> anyhow::Result<()> {
        let text = format!("Welcome to Slop War, {handle}!\n\nConfirm your email to receive battle reports:\n{link}\n");
        let html = format!(
            "<p>Welcome to Slop War, <b>{handle}</b>!</p>\
             <p><a href=\"{link}\">Confirm your email</a> to receive battle reports.</p>"
        );
        self.send(to, "Confirm your Slop War email", &text, &html).await
    }
}
