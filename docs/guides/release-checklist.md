# Release Checklist

Gate for releasing a product built on Head Stack. Complete every applicable checkbox with real command output; never mark a check done if it was not run. Use `not verified — <reason>` for anything blocked by missing deps, offline access, Docker, devices or external credentials.

Related: [Sync base updates](sync-base-updates.md) · [Development guide](development.md) · [Plugins](plugins.md) · [Base contract](../architecture/base-contract.md) · [Stack architecture](../architecture/stack.md) · [Lineage](../lineage.md)

**Roles:** only the primary integrator commits, tags, pushes and runs the final repo-wide gate. Managers/workers collect targeted evidence and never commit/push. Run workspace validation commands one at a time (host memory is limited). Product releases use product semver tags `vX.Y.Z`; `base-vX.Y.Z` tags are only for Head Stack base releases by `base-manager` + primary integrator.

Release identifiers:

| Field | Value |
| --- | --- |
| Product / version / tag | `<product> / vX.Y.Z` |
| Candidate commit SHA | `<sha>` |
| Base tag synced | `base-vX.Y.Z` |
| CI run | `<link / status>` |
| Primary integrator / date | `<name> / YYYY-MM-DD` |

## 1. Base verification

- [ ] `bun run check:base` exits 0 with no base-contract violations. Expected checks: scope derived from root package name; every workspace package `@<rootName>/*`; required docs/agents present; forbidden remnants absent (`@deployer/`, `@pinpoint/`, `com.pinpoint`, `pinpoint-` case-insensitive outside allowed docs/lineage); Bun-only lockfile (no npm/pnpm/yarn lockfiles); `bunfig.toml` isolated linker; Turbo env pass-through rules (`HOME`, `BUN_INSTALL`, `TMPDIR`); no legacy `apps/api/tier` layout.
- [ ] Upstream references remain intact: `N0SAFE-LABS/head-stack`, `N0SAFE-LABS/headstack`, `head-stack.git`.
- [ ] Base docs/agents/scripts were not edited for product-specific behavior; product docs live in product-owned files (`docs/implementation-status.md`, `docs/roadmap.md`, `docs/decisions/`, `docs/architecture/product-*.md`). Product release notes/changelog updated.
- [ ] Workspace scope rename was done only via `init:product` (or documented); no mixed `@head-stack/*` / `@<scope>/*` references in product code.

```bash
bun run check:base
```

Expected: exit 0, no violations.

## 2. Clean install

- [ ] `bun install --frozen-lockfile` succeeds from a clean checkout (fresh clone of the candidate commit, no pre-existing `node_modules/` or `vendor/`). Expected: lockfile unchanged, workspace links installed, no resolution errors.
- [ ] Standalone clone resolves `@n0safe-labs/*` from the registry (no committed `vendor/`); in a workspace-linked product, `vendor/` is git-ignored and absent from the release commit. If registry auth is needed, `NODE_AUTH_TOKEN`/`PACKAGES_TOKEN` is supplied via CI/local secret, never committed.
- [ ] Lockfile is up to date after all manifest changes; `git status --short` is clean and no generated output (`.next/`, `.turbo/`, `dist/`, `.expo/`) is staged.
- [ ] In the `/Users/mathis/projects/workspace` workflow, refresh local org packages first if they changed: `bun run ws link on <name>`, then `bun install` in the product.

```bash
# from a fresh clone at <candidate-sha>, or a disposable directory outside the working tree
git clone <product-repo-url> /tmp/<product>-release-check
cd /tmp/<product>-release-check
git checkout <candidate-sha>
bun install --frozen-lockfile
git status --short
```

Expected: install exit 0, status clean, no `vendor/` tracked. Offline/registry failure: mark blocked, do not tag.

## 3. Static gates

Run each command separately from the product root; record exact result. Never substitute raw `tsc`, `eslint` or `npx tsc`.

- [ ] `bun run format:check` — exit 0 (Prettier via `@n0safe-labs/config-prettier`).
- [ ] `bun run lint` — exit 0 (Bun built-in linter, type-aware, workspace ESLint presets).
- [ ] `bun run type-check` — exit 0 (TypeScript 6.0.3 via `bun check --no-script` per workspace).
- [ ] `bun run test` — exit 0; Vitest 5 colocated `*.spec.ts` suites pass across product workspaces (`!@n0safe-labs/*`). Record test counts/failures.
- [ ] `bun run build` — exit 0; API type-check/build and web Next.js production build succeed (and other product apps' build scripts).
- [ ] `bun run check` — exit 0; aggregate final gate (`check:base` + Turbo lint, test, type-check `--continue`, filtered to product workspaces). Primary integrator runs this.

```bash
bun run format:check
bun run lint
bun run type-check
bun run test
bun run build
bun run check
```

Expected: all exit 0. A failure in any gate blocks release; fix in the owning manager scope. Note any skipped workspace/gate and why.

## 4. Expo config and bundle validation

Run from `apps/mobile` (requires deps installed):

- [ ] `npx expo config --type public` prints resolved public config JSON and exits 0. Expected fields present/correct: `name`, `slug`, `scheme`, `version`, `ios.bundleIdentifier`, `android.package`, plugins and permission strings actually needed. No secrets: `EXPO_PUBLIC_*` values are public by design; never put API secrets/tokens in them.
- [ ] `npx expo export --platform ios --output-dir <temp-dir>/ios` exits 0 and emits a JS bundle/assets. Bundle export succeeds.
- [ ] `npx expo export --platform android --output-dir <temp-dir>/android` exits 0 and emits a JS bundle/assets.
- [ ] Export artifacts are in a temp directory outside the repo or removed; nothing generated is staged.

```bash
cd apps/mobile
npx expo config --type public
EXPORT_DIR="$(mktemp -d)"
npx expo export --platform ios --output-dir "$EXPORT_DIR/ios"
npx expo export --platform android --output-dir "$EXPORT_DIR/android"
```

**Scope of this check:** `expo config` and `expo export` validate configuration resolution and JavaScript bundling/assets. They do **not** compile native code, validate custom native modules/permissions at runtime, or prove device behaviour. Expo Go cannot validate custom native modules; native modules (maps, location/background geofencing, notifications, contacts, calendar, task-manager, SecureStore paths) require an Expo dev build (`bun run --cwd apps/mobile run:ios` / `bun run --cwd apps/mobile run:android` or EAS) and verification on a simulator/device. Record verified vs untested platforms honestly in the capability matrix; iOS cannot runtime-install executable/native plugin code.

## 5. Live DB smoke

Use a disposable local database and a fresh secret. Never point smoke at production; never commit `.env`.

```bash
cp .env.example .env
openssl rand -base64 32   # paste into BETTER_AUTH_SECRET (min 16 chars; not the placeholder)
# set DATABASE_URL, BETTER_AUTH_URL, WEB_ORIGIN, TRUSTED_ORIGINS, API_URL, NEXT_PUBLIC_*, EXPO_PUBLIC_API_URL for local smoke
```

- [ ] `bun run db:up` starts PostgreSQL 17 (`postgres:17-alpine`) on `localhost:5432`; container becomes healthy; product-specific `<compact>` names/credentials applied by `init:product`.
- [ ] `bun run db:migrate` applies the baseline + product migrations with exit 0 and records them in the migration ledger. Run again: expected `applied 0` and all migrations skipped (idempotent).
- [ ] API and web start cleanly in separate terminals (`bun run dev:api` and `bun run dev:web`, or `bun run dev`). Expected API listening on `:3001` (`/api`, `/api/auth`, `/api/health`); web on `:3100`.

```bash
bun run db:up
bun run db:migrate
bun run db:migrate
bun run dev:api   # terminal A
bun run dev:web   # terminal B
```

### Health and proxy

```bash
curl -fsS http://localhost:3001/api/health
curl -fsS http://localhost:3100/api/health
```

- [ ] Direct API health: HTTP 200 JSON with `status: "ok"`, timestamp and service name (product API). 
- [ ] Web same-origin proxy health: HTTP 200 same payload via `http://localhost:3100/api/*` (proxy forwards to `API_URL`); missing web route/API down behavior is acceptable (`502 {"error":"API unavailable"}` when API is stopped).

### Web cookie flow through same-origin proxy (real Postgres)

```bash
export SMOKE_EMAIL="smoke-$(date +%s)@example.test"
export SMOKE_PASSWORD='Use-A-Strong-Smoke-Password-123!'
COOKIE_JAR="$(mktemp)"

# sign-up
curl -i -c "$COOKIE_JAR" -X POST http://localhost:3100/api/auth/sign-up/email \
  -H 'Content-Type: application/json' \
  -H 'Origin: http://localhost:3100' \
  -d "{\"name\":\"Smoke Test\",\"email\":\"$SMOKE_EMAIL\",\"password\":\"$SMOKE_PASSWORD\"}"

# authenticated read using cookie
curl -fsS -b "$COOKIE_JAR" http://localhost:3100/api/me

# sign-in with fresh cookie jar
SIGNIN_JAR="$(mktemp)"
curl -i -c "$SIGNIN_JAR" -X POST http://localhost:3100/api/auth/sign-in/email \
  -H 'Content-Type: application/json' \
  -H 'Origin: http://localhost:3100' \
  -d "{\"email\":\"$SMOKE_EMAIL\",\"password\":\"$SMOKE_PASSWORD\"}"
curl -fsS -b "$SIGNIN_JAR" http://localhost:3100/api/me
curl -sS -o /dev/null -w '%{http_code}\n' http://localhost:3100/api/me   # no cookie → 401
```

- [ ] Sign-up succeeds (HTTP 200/201), session cookie returned through proxy with `Set-Cookie` (HttpOnly/session attributes preserved); `GET /api/me` with cookie returns `{ "user": { "id", "email", "name" } }`.
- [ ] Sign-in with fresh jar succeeds and `/api/me` returns the same user; unauthenticated `/api/me` returns 401. Sign-out clears session (verify via app or `POST /api/auth/sign-out`).
- [ ] Web page loads at `http://localhost:3100`, sign-in UI reaches authenticated shell; invalid credentials show an error, no stack trace/secret.

### Mobile bearer flow (direct API, real Postgres)

```bash
# direct API sign-in (mobile-style; no cookie jar)
curl -i -X POST http://localhost:3001/api/auth/sign-in/email \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$SMOKE_EMAIL\",\"password\":\"$SMOKE_PASSWORD\"}"

# copy the token from set-auth-token response header (or body token per bearer plugin) and verify:
export AUTH_TOKEN='<token-from-response>'
curl -fsS http://localhost:3001/api/auth/get-session -H "Authorization: Bearer $AUTH_TOKEN"
curl -fsS http://localhost:3001/api/me -H "Authorization: Bearer $AUTH_TOKEN"
```

- [ ] Sign-in response includes bearer token (`set-auth-token` header and/or body token) and user; token is accepted against `/api/auth/get-session` and `/api/me` with `Authorization: Bearer`; missing/invalid token returns 401. Mobile stores the token with SecureStore (web fallback localStorage only on web) and never logs it.
- [ ] Device/emulator reachability verified where claimed: iOS simulator uses `http://localhost:3001`, Android emulator `http://10.0.2.2:3001`, physical device a reachable LAN/HTTPS API URL; set `EXPO_PUBLIC_API_URL` accordingly. Native capability smoke (location/contacts/calendar/notifications/etc.) only counts after device/simulator check with a dev build; otherwise mark unverified.

Stop dev servers when done. Keep DB volume unless cleanup intended; `bun run db:down` stops it without deleting data. Delete smoke users if this is a persistent/shared environment. Live smoke cannot be replaced by in-memory tests; if Docker/Postgres is unavailable, mark this section **not verified — Docker/DB unavailable**.

## 6. Docs, status and capability matrix honesty

- [ ] `docs/implementation-status.md` updated: each feature/package marked implemented vs ported/reimplemented vs planned/design-only, with test/evidence reference and known gaps.
- [ ] `docs/roadmap.md` updated with current phase, completed scope and deferred work.
- [ ] Product architecture/decision docs updated under `docs/architecture/product-*.md` and `docs/decisions/`; base docs (`docs/architecture/base-contract.md`, `docs/architecture/stack.md`, `docs/changelog.md`, `docs/lineage.md`, base guides) unchanged except via base-manager upstream sync.
- [ ] Capability matrix included and honest: every row states status (`implemented` / `port only` / `design only` / `not implemented`), platforms verified (web/iOS/Android), verification method (unit/integration/device) and notes. Ports/interfaces/adapters are never claimed as implemented native features; Expo Go vs dev build/device status is explicit; untested platforms listed.
- [ ] Limitations listed plainly (e.g. untested platforms, single-node in-memory rate limiting, no offline sync unless implemented, missing external provider credentials, native plugins requiring app release, design-only ports, ignored non-goals).
- [ ] Product release notes/changelog + version references updated; no claims copied from legacy docs; screenshots/docs match actual product branding (no legacy names/secrets).

## 7. Security review

- [ ] **Secrets not committed:** inspect `git status --short`, staged diff and untracked files; no `.env`, tokens, private keys, real credentials, customer data or secrets in history/docs/screenshots/logs. `.env.example` contains placeholders only. Search carefully (do not paste secret values into reports).
- [ ] **Env defaults changed for release:** production `BETTER_AUTH_URL`, `WEB_ORIGIN`, `TRUSTED_ORIGINS`, `API_URL`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_API_URL`, `EXPO_PUBLIC_API_URL`, `DATABASE_URL` point at real HTTPS/hosts; DB credentials rotated from dev defaults; `.env` git-ignored.
- [ ] **`BETTER_AUTH_SECRET` strong:** generated with `openssl rand -base64 32` (min 16 chars, not the `.env.example` placeholder/default); stored in secret manager/env for deployment; not exposed to client bundles (`NEXT_PUBLIC_*`/`EXPO_PUBLIC_*` never contain secrets).
- [ ] **CORS/trusted origins:** API CORS allows only configured `WEB_ORIGIN` + `TRUSTED_ORIGINS`; no wildcard `*` with credentials; Better Auth trusted origins match real web origin(s); cookie auth goes through same-origin web proxy; mobile uses bearer tokens; production cookies use HTTPS/secure semantics.
- [ ] **Authn/authz checks:** session resolved server-side via `createHeadStackAuth`; no client-supplied user ID accepted as authority; every service/domain read/write/delete checks ownership/role/share authorization (UI gating is not security); protected routes require auth; rate limiting/security headers active on auth and sensitive endpoints; error responses avoid stack traces/secrets.
- [ ] **Zod boundaries / typing:** every external input/output, provider payload, webhook, plugin manifest, env and auth response validated with Zod; no `new Function`/`eval` or unsafe parsing; no `any`/`@ts-ignore` added in product code (review changed files with search tools).
- [ ] **Plugins (if implemented):** no downloaded JS/native code in web/mobile; manifests signed Ed25519 with canonical JSON verified against configured trusted keys only; only `published` install; explicit granular permissions; revoking required permission disables; dependencies/cycles checked; event handlers isolated; backend allowlisted adapters with timeout; native capability bundled in signed app release (`Requires app update`), never silent declarative fallback; central marketplace only; uninstall preserves domain data/provenance; required tests from [plugins guide](plugins.md#required-tests) pass.
- [ ] **Webhooks/remote HTTP (if implemented):** HTTPS + host allowlist; SSRF blocks private/loopback/link-local/multicast/unspecified IPv4/IPv6 incl. DNS resolution/pinning; redirects disabled or validated hop-by-hop manually; body-size and timeout limits; HMAC timing-safe verification + replay protection; OAuth/provider tokens sealed backend-only, never returned to clients/logs; fresh config/secrets per invocation; failures isolated.
- [ ] **Dependencies/supply chain:** only Bun workspace/catalog deps, no second package manager/lockfile, no untrusted registries; review new dependencies for need (`YAGNI`/stdlib/existing dep first); no known critical issues left unaddressed (note offline inability to audit if applicable); `vendor/` git-ignored.
- [ ] **Data safety/audit:** migrations never rewrite applied history; backup/restore or migration rollback plan documented for production; audit log covers sensitive operations (auth/admin/sharing/plugin actions) where implemented; smoke data removed/isolated; no PII in logs/tests.

## 8. CI parity

- [ ] `.github/workflows/ci.yml` exists for the product and mirrors local release gates: `bun install --frozen-lockfile` (with `NODE_AUTH_TOKEN`/packages auth if needed), `bun run check:base`, `bun run lint`, `bun run type-check`, `bun run test`, `bun run format:check`, `bun run build`.
- [ ] CI uses the intended Bun version/toolchain, has no references to deleted legacy paths/apps, and any additional product jobs (DB service, e2e, deploy) are green or explicitly optional. No weaker local checks than CI.
- [ ] Required CI checks are green on the release candidate commit (attach run link/status); branch protection/required status checks enabled where repo policy requires.
- [ ] CI secrets are repository/organization secrets, not committed; workflow permissions least privilege; no artifacts containing secrets/.env.

## 9. Release artifacts

- [ ] Product semver chosen (major/minor/patch) and consistent across root/app version fields (e.g. `apps/mobile/app.config.ts` version, package versions if versioned); release notes describe features, fixes, breaking changes and limitations.
- [ ] Product tag is `vX.Y.Z`, annotated, created by the primary integrator only, and points at the CI-green commit. Do not create, move or delete `base-v*` tags in a product; base tags are only for Head Stack releases by `base-manager` + primary integrator. Never move/delete an already-pushed tag; release a new patch if needed.

```bash
git status --short          # expected: clean
git tag -a vX.Y.Z -m "<product> vX.Y.Z"
git push origin vX.Y.Z
```

- [ ] Tag content = candidate commit validated by CI and local gates; release notes/changelog published or attached; known limitations documented. Any deployable artifacts are built from that commit and checksummed/recorded if applicable.

## 10. Post-release smoke

- [ ] Fresh checkout/deployment of the tagged release passes install/config/health; verify against the released environment (not only local dev) with production-like env.
- [ ] `GET /api/health` (and web `/api/health` proxy) returns 200; web loads and sign-in/sign-out works with real HTTPS/cookies; mobile bearer flow works against reachable API URL if mobile is released.
- [ ] DB migrations report no pending/unexpected changes on deployed database; logs show no errors/secrets; smoke test user/data cleaned up; rollback path known.
- [ ] Record release verification (date, verifier, environment, commands/URLs, results, follow-ups) in release notes/quality evidence.

## Command reference

Run from the product root unless noted; one workspace validation command at a time. Final repo-wide gate only by the primary integrator.

| Command | Expected outcome |
| --- | --- |
| `bun run check:base` | Exit 0; no scope/docs/remnant/lockfile/linker/Turbo-env violations. |
| `bun install --frozen-lockfile` (clean clone) | Exit 0; lockfile unchanged; workspace links installed; no committed `vendor/`. |
| `bun run format:check` | Exit 0; Prettier formatting clean. |
| `bun run lint` | Exit 0; type-aware Bun/ESLint lint clean. |
| `bun run type-check` | Exit 0; all product workspaces type-check with TS 6 / `bun check --no-script`. |
| `bun run test` | Exit 0; Vitest 5 colocated specs pass. |
| `bun run build` | Exit 0; API/web/app production builds succeed. |
| `bun run check` | Exit 0; check:base + Turbo lint/test/type-check final aggregate. |
| `cd apps/mobile && npx expo config --type public` | Exit 0; resolved public config JSON (name, slug, scheme, version, identifiers, plugins, permissions); no secrets in public env. |
| `cd apps/mobile && npx expo export --platform ios\|android --output-dir <temp-dir>` | Exit 0; JS bundle/assets export. Verifies bundle only, not native compile/device runtime. |
| `bun run db:up` | PostgreSQL 17 container healthy on `localhost:5432`. |
| `bun run db:migrate` | Exit 0; baseline + product migrations applied (or all skipped on rerun; no pending changes). |
| `curl -fsS http://localhost:3001/api/health` | HTTP 200 JSON with `status: "ok"`, timestamp, product API service name. |
| `curl -fsS http://localhost:3100/api/health` | HTTP 200 same health via same-origin web proxy. |
| Web sign-up/sign-in curl through `:3100` + cookie jar + `GET /api/me` | Sign-up/sign-in succeed with `Set-Cookie`; cookie `/api/me` returns user; no-cookie `/api/me` returns 401. |
| Mobile-style sign-in on `:3001` + Bearer `GET /api/auth/get-session` and `/api/me` | Token returned (`set-auth-token`/body), Bearer requests return user; missing/invalid token 401. |
| `git tag -a vX.Y.Z -m "<product> vX.Y.Z"` + `git push origin vX.Y.Z` (primary only) | Annotated product tag on CI-green commit; base `base-v*` tags untouched. |

## Offline / missing prerequisites: what cannot be verified

Never check an item you could not execute. Mark it `- [ ] Not verified — <reason>` and record whether it blocks the release.

| Condition | Cannot verify | Required handling |
| --- | --- | --- |
| Offline / registry unavailable | `bun install --frozen-lockfile`, registry-resolved `@n0safe-labs/*`, Expo export if it needs assets/network | Treat install/CI as blocked; do not tag until a clean frozen install succeeds. Do not commit `vendor/` or weaken lockfile checks. |
| Dependencies not installed | lint, type-check, test, build, `expo config`/`export`, targeted tests | Report not run; install in clean checkout. Never claim static gates passed from prior runs. |
| Docker unavailable | `db:up`, `db:migrate`, live Postgres health/auth (web cookie + mobile bearer) | Mark live smoke unverified; in-memory/unit tests do not satisfy it. Release blocked unless primary explicitly accepts the risk in release notes. |
| No simulator/device/dev build | Native module behaviour, permissions, background location/geofence, notifications, contacts/calendar, SecureStore hardware path, plugin native capabilities | `expo config`/`export` only prove config + JS bundle. Mark capability matrix rows unverified/untested; run dev build + simulator/device check before claiming native support. iOS native code cannot be runtime-installed; requires signed app release. |
| Missing `PACKAGES_TOKEN` / GitHub Packages auth | Clean standalone install of private `@n0safe-labs/*` org packages; CI install | Mark blocked; provide secret via env/CI, never commit token or `vendor/`. |
| No external OAuth/webhook provider credentials | Live provider sync, outbound webhook delivery, inbound webhook verification against a real service | Unit-test SSRF/HMAC/timeout/allowlist logic; mark live integration unverified and list as limitation. Do not fake live verification. |
| Platform not run (e.g. no Android/iOS/web device) | That platform's runtime/UI/native behaviour | List explicitly as untested in capability matrix and limitations. Only claim what was actually exercised. |

Release sign-off (primary integrator):

```text
Product / version / tag:
Commit SHA / CI run:
Base tag synced:
Commands run + results:
Live smoke results:
Unverified items / limitations:
Security exceptions/waivers:
Release decision: go | no-go
Verified by / date:
```
