# Changelog

Base changes are versioned with git tags `base-vX.Y.Z` and recorded here. Product changes belong in the product repo's own changelog/docs.

## base-v1.0.0 — 2026-12-15

Initial Head Stack base extraction.

### Added

- Generic base extracted from Deployer → Pinpoint transformation; **base only, no task/plugin/product domain**.
- Workspace: Bun 1.4.3 workspaces + catalogs + isolated linker (`bunfig.toml`), Turborepo 2.11 (`turbo.json` with strict env pass-through for `HOME`/`BUN_INSTALL`/`TMPDIR`), TypeScript 6.0.3, local `@head-stack/config-eslint` presets (library/react/nextjs/nestjs), Prettier via `@n0safe-labs/config-prettier`, Vitest 5.1.2, root scripts (`dev`, `dev:web`, `dev:api`, `dev:mobile`, `db:up`, `db:down`, `db:generate`, `db:migrate`, `build`, `type-check`, `lint`, `lint:fix`, `test`, `format`, `format:check`, `check:base`, `check`, `init:product`, `clean`).
- Base packages:
  - `@head-stack/api-contracts` — oRPC contracts + Zod schemas + `COMMON_ERRORS` (`healthContract`, `authContract`, `appContract`).
  - `@head-stack/auth` — `createHeadStackAuth` (Better Auth + Drizzle pg `authSchema`, email/password, bearer plugin, `/api/auth`, deduped trusted origins, 30d/1d session) + session helpers.
  - `@head-stack/database` — `authSchema`, `createDatabase`, custom SQL migrator (`listMigrationFiles`, `splitStatements`, `applyMigrations`), baseline auth migration, drizzle config.
  - `@head-stack/ui` — `cn`, `Button`, `Badge`.
- App shells:
  - `apps/api` — NestJS 12 + Express 5 + oRPC host, Better Auth module + session middleware, Zod env parsing, health module, rate limit and security headers.
  - `apps/web` — Next.js 16.5.1 App Router shell, TanStack Query providers, auth screen/session gate, `/api/[...path]` same-origin proxy, nextjs ESLint preset.
  - `apps/mobile` — Expo SDK 58 / Expo Router shell, sign-in, tabs, SecureStore bearer auth, theme, `app.config.ts`.
- Infra/tooling: `infra/docker/compose/docker-compose.dev.yml` (postgres:17-alpine, headstack user/pass/db/volume/container), root `docker-compose.yml`, `.env.example`, `.husky` pre-commit, `.github/workflows/ci.yml`.
- Scripts: `scripts/check-base.ts` (base invariant checks) and `scripts/init-product.ts` (product rebrand/scope rename with `--title`, `--scope`, `--dry-run`; protects upstream links and skips docs/agents/check scripts/lockfile).
- Docs: README, AGENTS, architecture (`base-contract.md`, `stack.md`), guides (`create-product`, `development`, `manager-playbook`, `sync-base-updates`, `migrate-legacy-product`, `plugins`, `release-checklist`), `changelog.md`, `lineage.md`.
- Agent definitions: 9 managers under `.opencode/agents/` (`base-manager`, `bootstrap-manager`, `legacy-migration-manager`, `backend-manager`, `plugin-manager`, `web-manager`, `mobile-manager`, `sync-manager`, `quality-docs-manager`).

### Changed

- None (initial release).

### Removed

- All Deployer product/platform code and all Pinpoint product-domain code (tasks, lists, categories, people, places, location/notification engines, provider packages, plugin packages/runtime/marketplace/adapters, task/map screens). Only reusable generic base kept.

### Fixed

- None (initial release).

### Breaking changes

- None (initial release).

## Entry conventions (future releases)

- Heading format: `## base-vX.Y.Z — YYYY-MM-DD`.
- Group entries under `### Added`, `### Changed`, `### Removed`, `### Fixed`, and always include `### Breaking changes` (write `None` when none).
- Every breaking change (public package signature, env var, root script, migration ledger/layout, auth/session behavior) requires a major bump (`base-vX+1.0.0`), migration notes, and an update to the sync guide.
- Generic base-only changes go through `base-manager`; record product-domain changes in the product repo, never in base releases.
