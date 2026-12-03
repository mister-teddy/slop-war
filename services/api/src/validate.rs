// Input validation. Handles and ids end up in git branch names and file paths, so they are
// restricted to lowercase ASCII letters, digits and single hyphens.

fn slug(s: &str, min: usize, max: usize) -> bool {
    (min..=max).contains(&s.len())
        && s.bytes().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == b'-')
        && !s.starts_with('-')
        && !s.ends_with('-')
        && !s.contains("--")
}

/// Player handle: also the branch `users/<handle>`.
pub fn handle(s: &str) -> bool {
    slug(s, 3, 32)
}

/// Creation id (race, unit or bot).
pub fn creation_id(s: &str) -> bool {
    slug(s, 1, 40)
}

pub fn email(s: &str) -> bool {
    let Some((local, domain)) = s.split_once('@') else { return false };
    s.len() <= 254
        && !local.is_empty()
        && domain.contains('.')
        && !domain.starts_with('.')
        && !domain.ends_with('.')
        && !domain.contains('@')
        && !s.chars().any(|c| c.is_whitespace() || c.is_control())
}

pub fn password(s: &str) -> bool {
    (8..=128).contains(&s.chars().count())
}

/// A content kind and its directory on a user branch.
pub fn kind_dir(kind: &str) -> Option<&'static str> {
    match kind {
        "race" | "races" => Some("races"),
        "unit" | "units" => Some("units"),
        "bot" | "bots" => Some("bots"),
        _ => None,
    }
}

/// A reference to published content: `<races|units|bots>/<id>` or `.../<id>/v<n>`.
pub fn entry_ref(s: &str) -> bool {
    let parts: Vec<&str> = s.split('/').collect();
    match parts.as_slice() {
        [kind, id] => kind_dir(kind) == Some(*kind) && creation_id(id),
        [kind, id, v] => kind_dir(kind) == Some(*kind) && creation_id(id) && version_of(&format!("{v}.json")).is_some(),
        _ => false,
    }
}

/// `v3.json` / `v3.ts` -> 3.
pub fn version_of(file: &str) -> Option<u32> {
    let stem = file.strip_suffix(".json").or_else(|| file.strip_suffix(".ts"))?;
    let n = stem.strip_prefix('v')?;
    if n.is_empty() || n.starts_with('0') || !n.bytes().all(|c| c.is_ascii_digit()) {
        return None;
    }
    n.parse().ok()
}

/// Turn a GitHub login into a valid handle (lowercase, hyphens, 3..=32 chars).
pub fn handle_from_login(login: &str) -> String {
    let mut out = String::new();
    for c in login.to_ascii_lowercase().chars() {
        let c = if c.is_ascii_lowercase() || c.is_ascii_digit() { c } else { '-' };
        if c == '-' && (out.is_empty() || out.ends_with('-')) {
            continue;
        }
        out.push(c);
    }
    out.truncate(32);
    let mut out = out.trim_end_matches('-').to_string();
    if out.len() < 3 {
        out.push_str(if out.is_empty() { "player" } else { "-gh" });
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn handles() {
        assert!(handle("alice"));
        assert!(handle("bear-lord-9"));
        assert!(!handle("al"));
        assert!(!handle("Alice"));
        assert!(!handle("-alice"));
        assert!(!handle("alice-"));
        assert!(!handle("a--b"));
        assert!(!handle("a/b"));
        assert!(!handle("../x"));
        assert!(!handle(&"a".repeat(33)));
    }

    #[test]
    fn emails() {
        assert!(email("a@b.co"));
        assert!(!email("a@b"));
        assert!(!email("ab.co"));
        assert!(!email("a b@c.co"));
        assert!(!email("a@b@c.co"));
    }

    #[test]
    fn versions_and_refs() {
        assert_eq!(version_of("v1.json"), Some(1));
        assert_eq!(version_of("v12.ts"), Some(12));
        assert_eq!(version_of("v0.json"), None);
        assert_eq!(version_of("v01.json"), None);
        assert_eq!(version_of("README.md"), None);
        assert!(entry_ref("bots/rush"));
        assert!(entry_ref("races/birds/v3"));
        assert!(!entry_ref("bot/rush"));
        assert!(!entry_ref("bots/../x"));
        assert!(!entry_ref("bots/rush/latest"));
    }

    #[test]
    fn logins() {
        assert_eq!(handle_from_login("Mister_Teddy"), "mister-teddy");
        assert_eq!(handle_from_login("ab"), "ab-gh");
        assert_eq!(handle_from_login("--"), "player");
        assert!(handle(&handle_from_login("X__y.Z")));
        assert!(handle(&handle_from_login(&"Ab-".repeat(20))));
    }
}
