# Slop War API (`services/api`)

Lean Rust AWS Lambda (ARM64 `provided.al2023`, Function URL) providing a **GraphQL-only API** (`POST /graphql`, SDL at `GET /graphql`) backed by DynamoDB (auth & email only) and GitHub branches (`users/<handle>` and `ledger`).

## Architecture

- **Public reads bypass Lambda (\$0):** Races, units, bots, leaderboard, match history, and replays are read directly from GitHub (`raw.githubusercontent.com/<repo>/users/<handle>/...` and `/ledger/...`).
- **Authenticated writes & private state (`POST /graphql`):**
  - `QueryRoot`: `health`, `me` (JWT), `workerRecipients(handles)` (`X-Worker-Secret`)
  - `MutationRoot`: `register`, `login`, `updateMe(digestPref)`, `publishCreation(kind, id, content, format)`, `createChallenge(defender, entry, defenderEntry, map)`, `triggerDaily` (`X-Worker-Secret`, invoked by AWS EventBridge Scheduler `slop-war-daily` at 07:23 & 18:23 UTC to dispatch `.github/workflows/daily.yml`)
  - SDL schema is served at `GET /graphql` and committed at [`schema.graphql`](./schema.graphql) (ready for `genql` or future MCP wrappers).
- **Browser / Email Redirect Callbacks (HTTP standards only):**
  - `GET /health` → `ok`
  - `GET /auth/github` & `GET /auth/github/callback` (GitHub OAuth redirect)
  - `GET /auth/verify` (email confirmation link redirect)
  - `GET|POST /unsub` (RFC 8058 one-click email unsubscribe)

## Local development

```bash
cargo clippy --all-targets -- -D warnings
cargo test
```
