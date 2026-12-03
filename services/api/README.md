# Slop War API (`services/api`)

Rust (`axum`) on an AWS Lambda Function URL. Only private auth & email data lives in
DynamoDB; everything public (creations, match queue) is written to GitHub branches.

| Where | What |
|---|---|
| DynamoDB `slop-war` (PK only, no GSIs) | `USER#<handle>`, `EMAIL#<email>` → handle, `GITHUB#<id>` → handle |
| Branch `users/<handle>` (orphan) | `races/<id>/v<n>.json`, `units/…`, `bots/…` (`.ts` allowed) |
| Branch `ledger` (orphan) | `queue/challenges/<ulid>.json` (consumed by GitHub Actions) |

## Endpoints

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/health` | | `ok` |
| POST | `/auth/register` | | `{handle, email, password}` → `201 {token, handle}`, creates `users/<handle>`, sends verification email |
| POST | `/auth/login` | | `{login, password}` (`login` = handle or email) → `{token, handle}` |
| GET | `/auth/verify?handle&token` | | from the email; redirects to `FRONTEND_URL/?verified=1\|0` |
| GET | `/auth/github` | | starts GitHub OAuth |
| GET | `/auth/github/callback` | | redirects to `FRONTEND_URL/#auth=<jwt>&handle=<h>` or `#auth_error=<msg>` |
| GET/POST | `/unsub?handle&token` | | one-click unsubscribe (POST for `List-Unsubscribe-Post`) |
| GET | `/me` | Bearer | handle, email, `email_verified`, `digest_pref`, … |
| PATCH | `/me` | Bearer | `{digest_pref: "daily" \| "off"}` |
| PUT | `/creations/{race\|unit\|bot}/{id}` | Bearer | body `application/json` (object) or `text/typescript`; writes the next `v<n>` → `201 {version, path, url}` |
| POST | `/challenges` | Bearer, verified email | `{defender, entry, defender_entry, map?}`; entries are `bots/<id>` or `bots/<id>/v<n>` (also `races/`, `units/`) → `202` |
| POST | `/worker/recipients` | `X-Worker-Secret` | `{handles: [...]}` → `{handle: {email, digest_pref, unsub_url}}`, only verified + `daily` |

Errors are `{"error": "..."}` with a meaningful status. Sessions are 30-day HS256 JWTs.

## Configuration

| Variable | Required | Default |
|---|---|---|
| `JWT_SECRET` | yes (≥ 32 bytes) | also keys unsubscribe tokens; rotating it logs everyone out and voids old unsub links |
| `WORKER_SECRET` | yes (≥ 32 bytes) | |
| `API_URL` | on Lambda | `http://localhost:$PORT`; the Function URL, used in email links and the OAuth redirect |
| `FRONTEND_URL` | | `https://slop-war.com` (also the CORS origin, plus `http://localhost:5173`) |
| `TABLE_NAME` | | `slop-war` |
| `GITHUB_REPO` | | `mister-teddy/slop-war` |
| `GITHUB_TOKEN` | for writes | unset → creations/challenges return 503 |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | for GitHub sign-in | unset → `/auth/github` returns 503 |
| `RESEND_API_KEY` | for email | unset → emails are logged |
| `EMAIL_FROM` | | `Slop War <noreply@slop-war.com>` |
| `DYNAMODB_ENDPOINT` | local only | e.g. `http://localhost:8000`; table is auto-created |

Generate secrets with `openssl rand -base64 48`.

## Run locally

```bash
docker run -d --name ddb -p 8000:8000 amazon/dynamodb-local
cd services/api
AWS_REGION=us-east-1 AWS_ACCESS_KEY_ID=x AWS_SECRET_ACCESS_KEY=x \
DYNAMODB_ENDPOINT=http://localhost:8000 \
JWT_SECRET=$(openssl rand -base64 48) WORKER_SECRET=$(openssl rand -base64 48) \
cargo run
```

```bash
curl -s localhost:3000/auth/register -H 'content-type: application/json' \
  -d '{"handle":"alice","email":"alice@example.com","password":"correct horse"}'
cargo test
```

## Deploy (GitHub Actions — recommended)

[`.github/workflows/deploy-api.yml`](../../.github/workflows/deploy-api.yml) builds the ARM64 zip,
deploys [`infra.yaml`](infra.yaml) (DynamoDB `slop-war` provisioned 5/5, 7-day LogGroup,
least-privilege IAM role), creates/updates the Lambda + Function URL, wires `API_URL`, and smoke
tests `/health`.

1. Add these **Repository Secrets** in GitHub → Settings → Secrets and variables → Actions
   *(GitHub disallows user secrets starting with `GITHUB_`, hence the `SLOP_`/`GH_` prefixes)*:
   - `AWS_ACCESS_KEY_ID` + `AWS_SECRET_ACCESS_KEY` (or `AWS_ROLE_ARN` for GitHub OIDC)
   - `JWT_SECRET` (≥ 32 bytes, e.g. `openssl rand -base64 48`)
   - `WORKER_SECRET` (≥ 32 bytes)
   - `SLOP_GITHUB_TOKEN` *(optional at first)* — fine-grained PAT with **Contents: read & write**
   - `RESEND_API_KEY` *(optional at first)*
   - `GH_OAUTH_CLIENT_ID`, `GH_OAUTH_CLIENT_SECRET` *(optional at first)*
2. *(Optional)* Set repo variable `AWS_REGION` (default `us-west-2`; also selectable when manually
   running the workflow: `us-west-2`, `us-east-1`, `ap-northeast-1`, `ap-southeast-1`).
3. Run **Actions → Deploy API to AWS Lambda → Run workflow**. The live Function URL is printed in
   the run summary.

### Manual deploy (AWS CLI + cargo-lambda)

```bash
pip install cargo-lambda   # or: brew install cargo-lambda/tap/cargo-lambda

# 1. Table: provisioned 5/5 stays inside the free 25 RCU / 25 WCU (on-demand is not free).
aws dynamodb create-table --table-name slop-war \
  --attribute-definitions AttributeName=PK,AttributeType=S \
  --key-schema AttributeName=PK,KeyType=HASH \
  --provisioned-throughput ReadCapacityUnits=5,WriteCapacityUnits=5

# 2. Build & deploy (ARM64, rustls only, no OpenSSL).
cd services/api
cargo lambda build --release --arm64
cargo lambda deploy slop-war-api --memory 512 --timeout 15 \
  --env-var TABLE_NAME=slop-war,JWT_SECRET=...,WORKER_SECRET=...,GITHUB_TOKEN=...,RESEND_API_KEY=... \
  --enable-function-url
# then set API_URL to the printed Function URL (no trailing slash)
aws lambda update-function-configuration --function-name slop-war-api --environment ...

# 3. Cap concurrency so abuse can't run up a bill.
aws lambda put-function-concurrency --function-name slop-war-api --reserved-concurrent-executions 10
```

Grant the Lambda role only this (replace region/account):

```json
{
  "Effect": "Allow",
  "Action": ["dynamodb:GetItem", "dynamodb:BatchGetItem", "dynamodb:PutItem", "dynamodb:UpdateItem"],
  "Resource": "arn:aws:dynamodb:<region>:<account>:table/slop-war"
}
```

`TransactWriteItems` is authorized per item (`PutItem`/`UpdateItem`), so it needs no separate action.
Don't enable CORS on the Function URL: the app sends the CORS headers itself.

Memory: Argon2id (19 MiB, t=2) runs per register/login; 512 MB keeps it around 50 ms on ARM.

### GitHub setup

- **`GITHUB_TOKEN`**: fine-grained token for `mister-teddy/slop-war` with **Contents: read & write**,
  ideally from a bot account that is *not* a repo admin. Add a ruleset on `main` (PRs required,
  no bypass) so this token can only ever write `users/*` and `ledger`.
- **OAuth app** (Settings → Developer settings → OAuth Apps): callback URL
  `<API_URL>/auth/github/callback`.
- **Resend**: verify `slop-war.com`, create an API key with sending access.

## Security notes

- Passwords: Argon2id; unknown logins do the same work, so timing doesn't reveal accounts.
- GitHub sign-in links to an existing account with the same (GitHub-verified) email. If that
  account never verified its email, its password is removed, so a squatter who registered
  someone else's address loses access.
- Handles and ids are strict slugs, so they're safe in branch names and paths; a user can only
  write to their own branch (the handle comes from the JWT).
- Creations are not validated here; the match workflow runs `packages/check` before simulating.
- Not built (yet): password reset, resending the verification email, rate limiting beyond
  Lambda's concurrency cap.
