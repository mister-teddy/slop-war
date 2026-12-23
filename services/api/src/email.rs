// Transactional email through Resend. Without RESEND_API_KEY, emails are logged (dev).
// Batched digests are sent by GitHub Actions, not here.

use serde_json::json;

/// One card with the game's picture on top, as an email or a page. The digest in
/// `packages/cli/src/daily.ts` has the same look.
pub fn card(site: &str, title: &str, body: &str, button: (&str, &str)) -> String {
    let (href, label) = button;
    format!(
        "<!doctype html><html><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width\"><title>{title}</title></head>\
         <body style=\"margin:0;padding:0;background:#1a1646\">\
         <table width=\"100%\" cellpadding=\"0\" cellspacing=\"0\" style=\"background:#1a1646;color:#f4f2ff;font-family:'Chakra Petch','Segoe UI',Roboto,Helvetica,Arial,sans-serif\"><tr><td align=\"center\" style=\"padding:32px 12px\">\
         <table width=\"480\" cellpadding=\"0\" cellspacing=\"0\" style=\"max-width:480px;width:100%;background:#302e78;border:3px solid #0b0918;border-bottom-width:7px;border-radius:14px\">\
         <tr><td><img src=\"{site}/share.jpg\" width=\"480\" alt=\"Slop War\" style=\"display:block;width:100%;border-radius:11px 11px 0 0\"></td></tr>\
         <tr><td align=\"center\" style=\"padding:20px 24px 28px\">\
         <h1 style=\"margin:0 0 8px;font-size:24px\">{title}</h1><p style=\"margin:0 0 20px;font-size:16px;color:#aeabdf\">{body}</p>\
         <a href=\"{href}\" style=\"display:inline-block;padding:10px 24px;background:#ffc74d;border:3px solid #0b0918;border-bottom-width:6px;border-radius:11px;color:#3b1d02;font-weight:700;font-size:16px;text-decoration:none\">{label}</a>\
         </td></tr></table></td></tr></table></body></html>"
    )
}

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

    pub async fn send_verification(&self, to: &str, site: &str, handle: &str, link: &str) -> anyhow::Result<()> {
        let text = format!("Welcome to Slop War, {handle}!\n\nConfirm your email to receive battle reports:\n{link}\n");
        let html = card(site, &format!("Welcome, {handle}!"), "Get a battle report after your bots are challenged.", (link, "Confirm email"));
        self.send(to, "Confirm your Slop War email", &text, &html).await
    }
}
