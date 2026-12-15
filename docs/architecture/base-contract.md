# Base contract

Normative definition of what Head Stack ships, what a product adds, and what must stay true across base and derived products.

## Base vs product

| | Base (`head-stack`) | Product repo (after `init:product`) |
| --- | --- | --- |
| Purpose | Reusable generic foundation for N0SAFE-LABS products | One product's code, domain, schema and screens |
| Package scope | `@head-stack/*` | Product scope (default `@<name>/*`) |
| Domain | None | Tasks, lists, places, maps, plugins, or whatever the product owns |
| Tables | Auth baseline (`user`, `session`, `account`, `verification`) | Product tables + product migrations |
| Docs | `docs/architecture/*`, `docs/guides/*`, `docs/changelog.md`, `docs/lineage.md` | Product architecture/status/decisions added on top; base docs retained |
| Versioning | Git tags `base-vX.Y.Z` + changelog | Product releases; syncs base tags via upstream remote |
| Validation | `bun run check` | `bun run check`; same scripts, same gates |

Head Stack ships **no product-domain code**: no tasks, lists, places, locations, maps, plugin manifests/registry/runtime/SDK, marketplace, or domain engines. Anything product-specific belongs in the product repo.

## Layers

1. **Workspace root** — Bun workspaces + catalogs + isolated linker, Turborepo, root TypeScript/Prettier/Bun configs, root scripts, CI, compose, Husky.
2. **Apps shells** (`apps/api`, `apps/web`, `apps/mobile`) — generic wiring: NestJS oRPC host + auth/session + env/health; Next App Router providers/auth gate/proxy; Expo Router sign-in/tabs/auth token storage/theme.
3. **Base packages** (`packages/*`) — `api-contracts`, `auth`, `database`, `ui`; generic contracts and primitives, no product features.
4. **Tooling** (`tooling/config-eslint`) — local ESLint presets shared by every workspace.
5. **Infra/scripts/agents/docs** — Postgres dev compose, `scripts/check-base.ts`, `scripts/init-product.ts`, `.opencode/agents/*.md`, docs.

Dependency direction: apps compose packages; `@head-stack/auth` depends on `@head-stack/database`; `@head-stack/api-contracts` is independent; `@head-stack/ui` is presentational only. Product domain packages should depend on base packages, never the reverse.

## Folder map

```text
apps/
  api/        NestJS 12 + Express 5 + oRPC host shell
  web/        Next.js 16 App Router shell
  mobile/     Expo SDK 58 + Expo Router shell
packages/
  api-contracts/   oRPC contracts, Zod schemas, common errors
  auth/            Better Auth factory + session helpers
  database/        Drizzle auth schema, pg client, migration runner, migrations/, drizzle config
  ui/              cn, Button, Badge primitives
tooling/
  config-eslint/   @head-stack/config-eslint flat presets
infra/
  docker/compose/docker-compose.dev.yml   postgres:17-alpine
scripts/
  check-base.ts    structural invariant check
  init-product.ts  template rebrand/rename
.opencode/agents/  9 manager definitions
docs/
  architecture/    base-contract.md, stack.md
  guides/          create-product, development, manager-playbook, sync-base-updates, migrate-legacy-product, plugins, release-checklist
  changelog.md
  lineage.md
.github/workflows/ci.yml
.husky/  .env.example  bunfig.toml  docker-compose.yml  package.json  prettier.config.ts  tsconfig.json  turbo.json  vitest.config.mts
```

## What may / must not be added to base

Forbidden in base:

- Product domain: task/list/place/location/map features, product schemas or tables, product contracts/endpoints, product UI screens, native product capabilities.
- Plugin implementations (permissions catalog, manifest schemas, registry, runtime, SDK, marketplace, remote adapters).
- Product branding/names; deployer/pinpoint remnants.
- Product-specific dependencies, package manager changes, new lockfiles.
- Raw `tsc`/`eslint`/`npx` validation shortcuts or weakening `check-base.ts`.

Allowed in base:

- Generic fixes/improvements to the shells, base packages, tooling, scripts, CI, docs and agent definitions — through `base-manager` only.
- New generic contracts/helpers with tests that contain no product domain.
- Each accepted generic change updates `docs/changelog.md`, bumps base version/tag where applicable, and keeps `bun run check` green.

Products extend base by adding their own packages/apps/contracts/tables on top of the public contracts below. Do not edit base packages in a product checkout to add product features; make the base change upstream, then sync.

## Base package public contracts

### `@head-stack/auth`

- `createHeadStackAuth({ db, secret, baseURL, trustedOrigins?, webOrigin? })` → Better Auth instance.
  - Uses `drizzleAdapter` (`provider: 'pg'`, schema `authSchema`), email/password enabled, `bearer()` plugin, `basePath: '/api/auth'`, trusted origins deduped via `buildTrustedOrigins`, session `expiresIn` 30 days / `updateAge` 1 day.
  - `secret` and `baseURL` are required non-empty strings; empty throws.
- Type `HeadStackAuth`.
- Session helpers in `src/session.ts`: `toAuthContext`, types `HeadStackSession`, `AuthContext`; re-exports `fromNodeHeaders`, `toNodeHandler` from Better Auth node helpers.
- `src/index.ts` re-exports config + session.

### `@head-stack/database`

- `authSchema` (plus Drizzle auth table definitions: `user`, `session`, `account`, `verification`).
- `createDatabase(url)` — pg `Pool` + Drizzle node-postgres → `{ db, pool, close }`; throws on empty URL. Types `DatabaseClient`, `HeadStackDatabase`.
- Custom SQL migrator: `listMigrationFiles`, `splitStatements` (splits on `--> statement-breakpoint`), `applyMigrations(pool, folder?)` — transactional per migration, records applied migrations in a migration ledger table; baseline migration under `packages/database/migrations/<timestamp>_<seq>_<slug>/migration.sql`.
- CLI `packages/database/src/migrate-cli.ts` (wired to `db:migrate`), `drizzle.config.ts` (`db:generate`). Products add repositories/tables in this or product-owned packages (see development guide). No generated Drizzle journal.

### `@head-stack/api-contracts`

- oRPC contracts built from `@orpc/contract` + `@orpc/openapi` path metadata.
- `healthContract.check` — `GET /api/health`.
- `authContract` — current auth endpoints (e.g. `me` — `GET /api/me`).
- `appContract` — top-level composition of contract modules.
- `errors` — `COMMON_ERRORS`; `schemas` — shared Zod schemas.
- `src/index.ts` exports errors, schemas and contract modules.

### `@head-stack/ui`

- `cn` (`clsx` + `tailwind-merge`), `Button` (`ButtonProps`, `ButtonVariant`, `ButtonSize`), `Badge` (`BadgeProps`, `BadgeTone`).
- Tailwind 4 design primitives; subpath exports (`./cn`, `./button`, `./badge`).

## Apps shell contracts

- **`apps/api`**: NestJS app factory + `main.ts`, oRPC host via `@orpc/nest`, auth module mounting Better Auth at `/api/auth` and session middleware resolving cookie/bearer sessions once per request, env parsed with Zod, health module (`GET /api/health`), sliding-window rate limiting and security headers/CORS. `bodyParser: false` so the auth handler owns its raw bodies. Products add feature modules and boundary error mapping.
- **`apps/web`**: Next.js App Router shell with TanStack Query providers, auth screen/session gate, same-origin `/api/[...path]` route handler proxying to `API_URL` (`force-dynamic`; forwards methods/bodies/cookies and `set-cookie`; `cache: 'no-store'`; returns `502 { error: 'API unavailable' }` on upstream failure), nextjs ESLint preset, Tailwind 4.
- **`apps/mobile`**: Expo Router shell with sign-in, tabs, SecureStore bearer auth (token cached in memory, platform/version headers), theme and `app.config.ts`. Direct API calls via `EXPO_PUBLIC_API_URL`. Native adapters (maps, location, notifications, contacts, calendar, background tasks) are product additions with explicit permissions/config and device verification.

## Invariants enforced by `bun run check:base`

`scripts/check-base.ts` verifies:

- Required paths exist: `README.md`, `AGENTS.md`, `docs/architecture/base-contract.md`, `docs/guides/create-product.md`, `docs/guides/manager-playbook.md`, all 9 `.opencode/agents/*.md` manager files.
- Root scripts include `dev`, `check`, `db:up`, `db:migrate`, `check:base`, `init:product`.
- Workspaces include `apps/**`, `packages/**`, `tooling/**`, `vendor/**` globs (minus build/deps outputs).
- No `package-lock.json`, `pnpm-lock.yaml` or `yarn.lock`.
- `bunfig.toml` has `[install] linker = "isolated"`.
- `turbo.json` `globalPassThroughEnv` includes `HOME`, `BUN_INSTALL`, `TMPDIR`; no task `dependOn` on `^test`, `^lint` or `^type-check`.
- Forbidden remnants `@deployer/`, `@pinpoint/`, `com.pinpoint`, `pinpoint-` (case-insensitive) absent from `apps`, `packages`, `tooling`, `infra` and root configs (excluding `node_modules`, `dist`, `.next`, `vendor`, `bun.lock`, `docs`, `README`, `AGENTS`, `scripts/init-product.ts`, `scripts/check-base.ts`).
- No `apps/api/tier` legacy layout.
- Every workspace package name shares the root-derived scope `@<rootName>/` (base `@head-stack/`, product after init its own scope).

## Versioning, changelog, breaking changes

- Base releases are git tags `base-vX.Y.Z` (semver) and entries in [`docs/changelog.md`](../changelog.md). Initial tag: `base-v1.0.0`.
- Changelog sections: Added / Changed / Removed / Fixed; breaking changes get a dedicated **Breaking changes** section with migration steps. Only `base-manager` changes base behavior.
- Breaking change policy: never silently change an exported base contract (package signature, env var, script name, migration table layout, auth/session behavior). A breaking change requires a major `base-vX.0.0` bump, changelog entry, migration/sync notes in `docs/guides/sync-base-updates.md` and updated tests.
- Additive/no-op generic changes bump minor/patch as appropriate. Product-domain changes are not base releases.

## Upgrade / sync policy

- Each product keeps an `upstream` git remote pointing at `N0SAFE-LABS/head-stack` (protected by `init:product`). Pull tag `base-vX.Y.Z` via merge or rebase per product policy (see [`docs/guides/sync-base-updates.md`](../guides/sync-base-updates.md)); resolve conflicts in product-owned files first.
- Never fork base packages silently: product changes either extend base contracts in product code or go upstream to `base-manager` and flow back through a base tag.
- `scripts/init-product.ts` rewrites product branding/scope in text files while skipping `docs/**`, `.opencode/**`, `scripts/init-product.ts`, `scripts/check-base.ts`, `bun.lock` and dependency dirs, and protects upstream references (`N0SAFE-LABS/head-stack`, `N0SAFE-LABS/headstack`, `head-stack.git`).
- After any sync run `bun run check:base` then `bun run check`.
