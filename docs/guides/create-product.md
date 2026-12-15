# Create a Product

Canonical default workflow for turning Head Stack (`N0SAFE-LABS/head-stack`, tag `base-v1.0.0`) into a new product repo in the N0SAFE-LABS workspace.

Head Stack is the generic default base. No product domain belongs in it. Product-specific code, schemas, docs and decisions live in the product repo created from it.

Related docs:
- [Stack architecture](../architecture/stack.md)
- [Base contract](../architecture/base-contract.md)
- [Development guide](development.md)
- [Manager playbook](manager-playbook.md)
- [Legacy migration](migrate-legacy-product.md)
- [Sync base updates](sync-base-updates.md)
- [Plugins](plugins.md)
- [Release checklist](release-checklist.md)

## Prerequisites

| Requirement | Check | Notes |
| --- | --- | --- |
| GitHub CLI, authenticated | `gh auth status` | Need permission to create repos in target org. |
| Bun `>= 1.4.3` | `bun --version` | Repo pins `packageManager: bun@1.4.3`. |
| Docker running | `docker info` | PostgreSQL 17 dev container on port `5432`. |
| OpenCode | repo-local agents present | `.opencode/agents/*.md` auto-discovered. |
| Workspace clone | `/Users/mathis/projects/workspace` | Provides runner `bun run product` and `bun run ws link`. |
| Product category | e.g. `internal` | Products clone to `products/<category>/<name>` (git-ignored by workspace). |

## Command summary

Default path (run from `/Users/mathis/projects/workspace`): `bun run new:product <name> --title "Product Title"` (add `--local` to link local org packages, `--dry-run` to preview). It creates the GitHub repo from the template, clones it to `products/<category>/<name>`, runs `init:product` and installs dependencies.

| Step | Default | Manual fallback / details |
| --- | --- | --- |
| 1. Preview | `bun run new:product --dry-run <name> --title "Product Title"` | Prints repo, clone, init, install commands; no side effects. |
| 2. Create + clone + init + install | `bun run new:product <name> --title "Product Title"` | Options: `--category internal`, `--public`, `--local`, `--no-install`. |
| 3. Catalog entry | Add `products/<name>.json` in `N0SAFE-LABS/catalog` PR (snippet printed by command) | Follow workspace docs / catalog mechanism. |
| 4. Env | `cp .env.example .env` + `openssl rand -base64 32` | `.env` with real `BETTER_AUTH_SECRET`. |
| 5. Database | `bun run db:up && bun run db:migrate` | Postgres 17 up on `5432`; baseline migration applied. |
| 6. Dev | `bun run dev` | API on `:3001`, web on `:3100`. |
| 7. Mobile | `bun run dev:mobile` | Expo dev server for `apps/mobile`. |
| 8. Verify | `bun run check:base && bun run check && bun run build` | All gates pass. |

## 1. Create repo from template (default helper)

```bash
cd /Users/mathis/projects/workspace
bun run new:product <name> --title "Product Title" --dry-run
bun run new:product <name> --title "Product Title"
```

`<name>` is the product repo name (kebab-case, e.g. `my-product`). The helper uses `gh` to create `$ORG/<name>` from the `N0SAFE-LABS/head-stack` template, clones it into `products/<category>/<name>`, runs `init:product` and installs dependencies. It prints the catalog entry and next steps.

## 2. Manual fallback: create + clone from template

Use this only when the workspace helper is unavailable.

```bash
gh repo create <org>/<product> --template N0SAFE-LABS/head-stack --private --clone=false
git clone git@github.com:<org>/<product>.git /Users/mathis/projects/workspace/products/<category>/<name>
cd /Users/mathis/projects/workspace/products/<category>/<name>
```

`products/` is git-ignored by the workspace repo. `<category>` is the workspace product category (e.g. `internal`).

## 3. Record in workspace catalog

Add `products/<name>.json` to `N0SAFE-LABS/catalog` (PR) using the snippet printed by `new:product` (or the example below). The workspace runner discovers products from this catalog.

```bash
cd /Users/mathis/projects/workspace
bun run product    # lists known products
```

## 4. Initialize the product

Skip when using `bun run new:product` (already done). Manual fallback: always run `--dry-run` first and review the file list.

```bash
bun run init:product <name> --title "Product Title" --scope @<scope> --dry-run
bun run init:product <name> --title "Product Title" --scope @<scope>
```

Rules:
- `<name>`: kebab-case, 2–40 chars, starts with a letter. Example: `my-product`.
- `--title`: defaults to a title derived from `<name>`.
- `--scope`: defaults to `@<name>`. Example: `--scope @n0safe-labs` or `--scope @acme`.
- `compact` = `<name>` without hyphens (`my-product` → `myproduct`).
- App id = `com.<compact>.app`; URL scheme = `<compact>`.
- DB user/pass/db/volume/container use `<compact>` after init.

Replacements performed (all text files, including `.env.example`, `package.json`, Docker compose, app configs):

| From | To |
| --- | --- |
| `@head-stack/` | `@<scope>/` |
| `Head Stack` | `<Product Title>` |
| `head-stack` | `<name>` |
| `headstack` | `<compact>` |

Untouched by init:
- `docs/**`
- `.opencode/**`
- `scripts/init-product.ts`
- `scripts/check-base.ts`
- `bun.lock`
- dependency directories

Protected upstream references are never rewritten: `N0SAFE-LABS/head-stack`, `N0SAFE-LABS/headstack`, `head-stack.git`. They are kept for lineage and upstream sync.

If the generated scope/name is wrong, fix it before continuing. Don't hand-rewrite protected upstream URLs.

## 5. Link workspace org packages

From the workspace root (not the product directory):

```bash
cd /Users/mathis/projects/workspace
bun run ws link on <name>
```

This mirrors local `@n0safe-labs/*` workspaces (e.g. `config-prettier`, `config-vitest`, `config-typescript`) into `<product>/vendor/` (git-ignored). A standalone clone resolves registry versions instead. Re-run `ws link on` after local org package changes, then `bun install` in the product.

## 6. Install and configure environment

```bash
cd /Users/mathis/projects/workspace/products/<category>/<name>
bun install
cp .env.example .env
openssl rand -base64 32
```

Paste the generated value into `BETTER_AUTH_SECRET` in `.env`. `BETTER_AUTH_SECRET` requires at least 16 chars (API config validates with Zod in `apps/api/src/config/env.ts`).

`.env.example` keys (defaults before init; DB/container values become `<compact>` after init):

```dotenv
PORT=3001
API_URL=http://localhost:3001
WEB_ORIGIN=http://localhost:3100
DATABASE_URL=postgres://headstack:headstack@localhost:5432/headstack
BETTER_AUTH_SECRET=replace-with-a-long-random-secret
BETTER_AUTH_URL=http://localhost:3001
TRUSTED_ORIGINS=http://localhost:3100
NEXT_PUBLIC_APP_URL=http://localhost:3100
NEXT_PUBLIC_API_URL=http://localhost:3001
EXPO_PUBLIC_API_URL=http://localhost:3001
```

Ports: API `3001` (base `/api`, Better Auth `/api/auth`, health `/api/health`), web `3100`, Postgres `5432`.

## 7. Start database and apply migrations

```bash
bun run db:up
bun run db:migrate
```

- `db:up` starts PostgreSQL 17 via `infra/docker/compose/docker-compose.dev.yml`.
- `db:migrate` applies plain SQL migrations under `packages/database/migrations/<timestamp>_<seq>_<slug>/migration.sql` with the custom migrator and records them in the migration ledger.
- Add product schema with hand-written/checked SQL in new migration dirs and keep the baseline in sync with the Drizzle schema. Never edit an applied migration. See [development.md](development.md#database).

## 8. Run and verify

```bash
bun run dev          # API :3001 + web :3100 (turbo --filter api/web)
bun run dev:mobile   # Expo dev server (apps/mobile)
```

Verify:

```bash
curl http://localhost:3001/api/health
```

| Check | URL / result |
| --- | --- |
| API health | `GET http://localhost:3001/api/health` → `200` |
| Auth | `/api/auth` (Better Auth) |
| Web | `http://localhost:3100`, proxied `/api/*` via `apps/web/src/app/api/[...path]/route.ts` → `API_URL` |
| Mobile | Expo dev server; uses `EXPO_PUBLIC_API_URL` |

Quality gates (run one at a time; final gate only by primary integrator):

```bash
bun run check:base   # base preservation script (scripts/check-base.ts)
bun run check        # check:base + turbo lint test type-check
bun run build        # turbo build
```

Expected: `check:base` reports no base-contract violations; `check` passes lint/test/type-check across product workspaces (`!@n0safe-labs/*` filtered); `build` succeeds for API/web (and any product apps).

Individual focused commands: `bun run type-check`, `bun run lint`, `bun run test`, `bun run format:check`. See [development.md](development.md#validation).

## 9. Phase 0 audit decision

| Situation | Action |
| --- | --- |
| Legacy source exists (existing app, codebase, DB, domain to migrate) | Run Phase 0 audit with `legacy-migration-manager` before architecture. Audit is read-only, done by `explore` workers, and produces the legacy inventory/mapping. See [migrate-legacy-product.md](migrate-legacy-product.md). |
| Greenfield | Skip Phase 0. Go straight to architecture/domain/DB/API. |

Never port legacy code before audit. `legacy-migration-manager` owns the audit and migration plan; backend/web/mobile managers implement against it.

## 10. Product docs and decisions

Base docs stay as upstream references. Product owners add product-owned docs:

| Path | Purpose |
| --- | --- |
| `docs/implementation-status.md` | What is implemented vs ported vs planned (mark capability matrix honestly). |
| `docs/roadmap.md` | Product phases and milestones. |
| `docs/decisions/` | Product ADRs (numbered, dated). |
| `docs/architecture/product-*.md` | Product-specific architecture. |

Don't edit base docs in `docs/architecture/base-contract.md` or `docs/architecture/stack.md` for product specifics; those are governed by `base-manager` and remain upstream references.

## 11. Dispatch managers and phases

Agents live in `.opencode/agents/*.md` and are auto-discovered: `base-manager`, `bootstrap-manager`, `legacy-migration-manager`, `backend-manager`, `plugin-manager`, `web-manager`, `mobile-manager`, `sync-manager`, `quality-docs-manager`. Hierarchy: primary → manager → workers (`explore` read-only, `general` implementation), depth 2.

| Phase | Manager | When |
| --- | --- | --- |
| Bootstrap | `bootstrap-manager` | Init, workspace link, env, DB, first green run, product docs scaffold. Usually kick off via OpenCode `@bootstrap-manager` or subagent with description/prompt. |
| Phase 0 legacy audit | `legacy-migration-manager` | Only if legacy source exists. |
| Domain/DB/API | `backend-manager` | Contracts, schemas, migrations, Nest modules, auth. |
| Web | `web-manager` | Next.js App Router, UI, oRPC client, auth gate. |
| Mobile | `mobile-manager` | Expo Router, SecureStore bearer auth, native config. |
| Plugins | `plugin-manager` | Only if product needs plugins (manifest, permissions, signatures). |
| Offline/sync | `sync-manager` | Only if product needs offline/local-first sync. |
| Quality/docs/release | `quality-docs-manager` | Tests/docs/status/roadmap/release checklist. |

Example launch:

```text
@bootstrap-manager
Scope: verify my-product bootstrap (env, db, dev, check).
Own: docs/implementation-status.md, docs/roadmap.md, docs/decisions/0001-bootstrap.md.
Exclude: base docs, .opencode/**, package code.
Workers: explore for verification only.
Report: Status / Changed / Validated / Blocked / Commit plan.
```

Full templates, ownership rules and copy-pastable prompts: [manager-playbook.md](manager-playbook.md).

## 12. Verification, release and workspace runner

Daily verification:

```bash
bun run check:base
bun run check
bun run build
```

Release: complete [release-checklist.md](release-checklist.md). Architecture changes: update product `docs/implementation-status.md` and product architecture docs; base changes go through `base-manager` + [sync-base-updates.md](sync-base-updates.md).

Run product scripts from the workspace root:

```bash
cd /Users/mathis/projects/workspace
bun run product                 # list products
bun run product <name> check
bun run product <name> type-check
bun run product <name> test
```

Workspace agent/notes:
- Workspace runner executes the named script inside the product repo.
- `vendor/` holds mirrored local `@n0safe-labs/*` packages when linked via `bun run ws link on <name>`; it is git-ignored. Standalone clones resolve registry versions.
- After changing an org package, re-run `bun run ws link on <name>` and `bun install`.

## Failure notes

| Symptom | Fix |
| --- | --- |
| Unsure what init will change | Always run with `--dry-run` first; review list. |
| Init rejects name/scope | Name must be kebab-case 2–40 chars starting with a letter; scope prefixed `@`. |
| Protected upstream URL rewritten by hand | Restore `N0SAFE-LABS/head-stack`, `N0SAFE-LABS/headstack`, `head-stack.git`; init itself never rewrites them. |
| Product docs missing after init | Expected: `docs/**` and `.opencode/**` are untouched by init. Add product docs manually. |
| `@head-stack/config-eslint` cannot resolve after init | Re-run `bun install`; stale links/node_modules from before rename must be cleaned. Package refs should now be `@<scope>/config-eslint`. |
| `bun run db:up` port/name conflict | Another product container or local Postgres on `5432`. Stop it or adjust compose/env. |
| API fails env validation | `BETTER_AUTH_SECRET` min 16 chars; check `DATABASE_URL`, `WEB_ORIGIN`, `TRUSTED_ORIGINS`. |
| Web API calls 404/401 | Ensure API on `:3001`; proxy forwards cookies/set-cookie; `WEB_ORIGIN`/`TRUSTED_ORIGINS` match web origin `http://localhost:3100`. |
| Mobile native module missing in Expo Go | Use dev build: `bun run --cwd apps/mobile run:ios` / `run:android` (see mobile guide). |
| `vendor/` stale after org package edit | From workspace root: `bun run ws link on <name>`, then `bun install`. |
