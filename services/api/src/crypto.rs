// Passwords (Argon2id), session JWTs (HS256), random tokens and keyed tokens.

use argon2::Argon2;
use argon2::password_hash::{PasswordHasher, PasswordVerifier, phc::PasswordHash};
use base64::Engine;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use hmac::{Hmac, KeyInit, Mac};
use jsonwebtoken::{Algorithm, DecodingKey, EncodingKey, Header, Validation};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use subtle::ConstantTimeEq;

/// Sessions last 30 days; there is no refresh token, users just log in again.
const SESSION_SECS: u64 = 30 * 24 * 3600;

pub fn hash_password(password: &str) -> anyhow::Result<String> {
    Argon2::default()
        .hash_password(password.as_bytes())
        .map(|h| h.to_string())
        .map_err(|e| anyhow::anyhow!("argon2: {e}"))
}

pub fn verify_password(password: &str, phc: &str) -> bool {
    PasswordHash::new(phc)
        .map(|h| Argon2::default().verify_password(password.as_bytes(), &h).is_ok())
        .unwrap_or(false)
}

/// A hash to verify against when the account doesn't exist, so timing doesn't reveal it.
pub fn dummy_hash() -> &'static str {
    static HASH: std::sync::OnceLock<String> = std::sync::OnceLock::new();
    HASH.get_or_init(|| hash_password("not-a-real-password").expect("argon2"))
}

/// 256-bit random token, base64url.
pub fn random_token() -> String {
    let bytes: [u8; 32] = rand::random();
    URL_SAFE_NO_PAD.encode(bytes)
}

pub fn sha256_hex(s: &str) -> String {
    Sha256::digest(s.as_bytes()).iter().map(|b| format!("{b:02x}")).collect()
}

/// Constant-time equality for secrets of any length.
pub fn ct_eq(a: &str, b: &str) -> bool {
    Sha256::digest(a.as_bytes()).ct_eq(&Sha256::digest(b.as_bytes())).into()
}

/// Stateless token bound to a purpose and a subject (e.g. unsubscribe links).
pub fn keyed_token(key: &[u8], purpose: &str, subject: &str) -> String {
    let mut mac = <Hmac<Sha256> as KeyInit>::new_from_slice(key).expect("hmac accepts any key length");
    mac.update(purpose.as_bytes());
    mac.update(b"\0");
    mac.update(subject.as_bytes());
    URL_SAFE_NO_PAD.encode(mac.finalize().into_bytes())
}

#[derive(Serialize, Deserialize)]
struct Claims {
    sub: String,
    iat: u64,
    exp: u64,
}

fn now() -> u64 {
    std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0)
}

pub fn issue_jwt(secret: &[u8], handle: &str) -> anyhow::Result<String> {
    let iat = now();
    let claims = Claims { sub: handle.to_string(), iat, exp: iat + SESSION_SECS };
    Ok(jsonwebtoken::encode(&Header::new(Algorithm::HS256), &claims, &EncodingKey::from_secret(secret)?)?)
}

/// Returns the handle of a valid, unexpired session token.
pub fn verify_jwt(secret: &[u8], token: &str) -> Option<String> {
    let validation = Validation::new(Algorithm::HS256);
    let key = DecodingKey::from_secret(secret).ok()?;
    jsonwebtoken::decode::<Claims>(token, &key, &validation).ok().map(|d| d.claims.sub)
}

#[cfg(test)]
mod tests {
    use super::*;

    const KEY: &[u8] = b"0123456789abcdef0123456789abcdef";

    #[test]
    fn passwords() {
        let h = hash_password("hunter42!").unwrap();
        assert!(h.starts_with("$argon2id$"));
        assert!(verify_password("hunter42!", &h));
        assert!(!verify_password("hunter43!", &h));
        assert!(!verify_password("x", "garbage"));
    }

    #[test]
    fn jwts() {
        let t = issue_jwt(KEY, "alice").unwrap();
        assert_eq!(verify_jwt(KEY, &t).as_deref(), Some("alice"));
        assert_eq!(verify_jwt(b"another-key-another-key-another-key", &t), None);
        assert_eq!(verify_jwt(KEY, "nope"), None);
    }

    #[test]
    fn tokens() {
        assert_ne!(random_token(), random_token());
        assert_eq!(random_token().len(), 43);
        assert!(ct_eq("abc", "abc"));
        assert!(!ct_eq("abc", "abd"));
        let a = keyed_token(KEY, "unsub", "alice");
        assert_eq!(a, keyed_token(KEY, "unsub", "alice"));
        assert_ne!(a, keyed_token(KEY, "unsub", "bob"));
        assert_ne!(a, keyed_token(KEY, "other", "alice"));
    }
}
