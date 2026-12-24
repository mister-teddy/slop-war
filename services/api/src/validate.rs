// Input validation. Handles and ids end up in git branch names and file paths, so they are
// restricted to lowercase ASCII letters, digits and single hyphens.

fn slug(s: &str, min: usize, max: usize) -> bool {
    (min..=max).contains(&s.len())
        && s.bytes().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == b'-')
        && !s.starts_with('-')
        && !s.ends_with('-')
        && !s.contains("--")
}

/// Player handle: also the branch `users/<handle>`. The game signs its own bots and races as `@slop-war`.
pub fn handle(s: &str) -> bool {
    slug(s, 3, 32) && s != "slop-war"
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

/// Pinned content, `owner/id@version` (`formatRef` in @slopwar/api).
pub fn content_ref(s: &str) -> Option<(&str, &str, u32)> {
    let (owner, rest) = s.split_once('/')?;
    let (id, v) = rest.split_once('@')?;
    let version = version_of(&format!("v{v}.ts"))?;
    (handle(owner) && creation_id(id)).then_some((owner, id, version))
}

/// The seats of a match (`PlayerSetup[]`): 2 to 8, each on a pinned race, with a pinned bot or `None` for a player.
pub fn match_seats(players: &serde_json::Value) -> Option<Vec<Option<&str>>> {
    let players = players.as_array().filter(|p| (2..=8).contains(&p.len()))?;
    players
        .iter()
        .map(|p| {
            p["raceRef"].as_str().and_then(content_ref)?;
            match &p["bot"] {
                serde_json::Value::Null => Some(None),
                b => b.as_str().filter(|b| content_ref(b).is_some()).map(Some),
            }
        })
        .collect()
}

/// The takeovers of a timeline (`Takeover[]` in @slopwar/engine): a seat and a tick of the match, with pinned stand-in bots by seat.
pub fn takeovers(list: &serde_json::Value, seats: usize, ticks: u64) -> bool {
    let seated = |i: u64| i < seats as u64;
    list.as_array().is_some_and(|l| {
        (1..=32).contains(&l.len())
            && l.iter().all(|t| {
                t["tick"].as_u64().is_some_and(|n| n <= ticks)
                    && t["seat"].as_u64().is_some_and(seated)
                    && t["standIns"].as_object().is_some_and(|bots| {
                        bots.iter().all(|(i, b)| i.parse().is_ok_and(seated) && b.as_str().and_then(content_ref).is_some())
                    })
            })
    })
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
        assert_eq!(content_ref("amber-wren/sky-talon@3"), Some(("amber-wren", "sky-talon", 3)));
        assert_eq!(content_ref("bots/rush/v1"), None);
        assert_eq!(content_ref("a/../x@1"), None);
        assert_eq!(content_ref("amber-wren/rush@0"), None);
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
