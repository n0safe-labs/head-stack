# Migrate a Legacy Product

Reusable procedure for moving an existing product or monolith onto Head Stack without dragging its platform code, schema history, secrets, or tooling assumptions along. Based on the Deployer → Pinpoint → Head Stack extraction; see [Lineage](../lineage.md).

Related: [Create a product](create-product.md) · [Development guide](development.md) · [Manager playbook](manager-playbook.md) · [Base contract](../architecture/base-contract.md) · [Stack architecture](../architecture/stack.md) · [Plugins](plugins.md) · [Release checklist](release-checklist.md)

## Principles

- **Head Stack is the base.** A new product repo starts clean from the template (`init:product`), not from a copy of the legacy monolith.
- **Do not copy the monolith.** Keep only the generic engineering base; port product domain deliberately into product-owned packages/apps. Deployer's 73 workspaces, 8 API tiers + BFF, 191 migrations, Effect runtime, product RBAC/providers and dashboard were left behind; Pinpoint started clean from the same conventions.
- **Audit before editing.** Phase 0 is read-only. No legacy code is ported before the inventory, dependency graph, data/auth map and cleanup plan are approved.
- **Delete before adding.** Remove unused apps, tiers, migrations, providers, secrets and branding first; no compatibility shims or alias exports for legacy paths.
- **One phase, one gate.** Keep the repo buildable; each phase has entry/exit criteria, evidence and stop conditions. Managers/workers never commit or push; primary integrator owns commits and releases.
- **YAGNI for plugins/sync/Effect.** Add plugins, offline/sync or Effect only when the product has a concrete need (Phases 6–7 and the decision records below).

## Phase 0 — Audit (read-only)

Owner: `legacy-migration-manager` with `explore` workers. No source edits, no deletions, no installs or migrations against legacy data. Pinpoint's audit documented 73 workspaces, ~308 internal edges and 191 migrations before touching code; follow the same discipline.

Entry: legacy source path/branch/commit identified; read-only access and audit scope agreed with primary integrator; product name/scope decided (or explicitly open as audit risk).

Exit criteria: all deliverables below complete; every workspace/path classified; dependency blast radius, target layout mapping, cleanup/data migration plan, risks, phase gates and stop conditions documented; primary integrator approves the audit/migration plan; legacy source untouched.

Evidence: product-owned audit/migration docs citing inspected paths/counts; dependency graph/adjacency table; read-only commands only (inventory/import scans/package.json parsing; `git status` confirms no edits). Use the audit report template at the end of this guide.

### Deliverables

Write product-owned docs (do not overwrite base docs): e.g. `docs/architecture/product-phase-0-audit.md` and `docs/architecture/product-migration-plan.md`, plus a product ADR in `docs/decisions/` if needed. Pinpoint's lineage called these `phase-0-audit.md` and `migration-plan.md`; prefixing with `product-` keeps the base docs untouched.

| Deliverable | Required content |
| --- | --- |
| Inventory | Apps/packages/tooling/scripts/infra tables with path, package name, role, internal deps, source status, verdict, target mapping, notes. |
| Counts | Apps, packages, tooling, total workspaces, source files/lines, tests, migrations, internal dependency edges, highest fan-in/fan-out nodes. |
| Dependency graph | Workspace package.json edges (runtime/dev/peer/optional) plus import evidence; adjacency table/CSV or Mermaid; cycles and blast radius. |
| Stack versions | Legacy vs Head Stack target table (section "Stack target" below); note blockers like TypeScript/ESLint/linker/Expo constraints. |
| Authz / schema / routes map | Auth flows, roles/permissions, DB engines/tables/migrations, API routes/tiers/BFF/ports, web pages/domains, mobile/native features, background jobs/integrations. |
| Reuse/removal inventory | Every workspace classified as base, keep-convention, port-to-product, delete, or archive-read-only, with rationale. |
| Cleanup plan | Exact paths to delete/replace, order, CI/Docker/env/docs/branding cleanup, secrets handling, verification per step. |
| Risks & stop conditions | Blast radius, hidden coupling, data migration/loss risk, missing tests, tooling drift, security/secrets exposure, unresolved product decisions. |
| Target layout mapping | Legacy component → Head Stack package/app/scripts/docs location. |
| Phase gates | Entry/exit criteria, commands, evidence and stop conditions for Phases 1–8 (tailor the template below). |

### Inventory table

| Path | Package/workspace | Role | Internal deps (in/out) | Legacy status | Verdict | Target on Head Stack | Phase | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `<path>` | `<pkg-name>` | app/pkg/tooling/infra | e.g. `3 in / 5 out` | active/legacy/generated | `base` \| `keep-convention` \| `port` \| `delete` \| `archive-read-only` | `<target>` | `0..8` | evidence/links |

Counts table:

| Metric | Count | Method/evidence |
| --- | --- | --- |
| Apps / packages / tooling / other workspaces | `N / N / N / N` | root workspace globs + package.json discovery |
| Internal dependency edges | `N` | section "Dependency graph method" |
| Migrations | `N` | migration dirs/files list |
| Source files / lines | `N / N` | `rg --files` + line count for source extensions |
| Tests | `N` | spec/test file discovery |

### Dependency graph method

1. Read the root workspace globs and enumerate every workspace `package.json` (exclude `node_modules/`, `dist/`, `.next/`, `vendor/`, build/cache dirs). Build `workspaceName → path`.
2. For each workspace, read `dependencies`, `devDependencies`, `peerDependencies`, `optionalDependencies`; add edge `from → to` only when the dependency name is another workspace package. Record dependency kind (runtime/dev/peer/optional).
3. Cross-check imports to find undeclared/hidden edges and relative-path escapes across package boundaries: search source for workspace scope specifiers and relative imports leaving a workspace root. Import evidence wins for runtime coupling; package.json explains declared boundaries.
4. Compute fan-in/fan-out, cycles, and transitive blast radius for candidate reuse/deletion. Treat shared packages with high fan-in (legacy auth/schema/contracts/shared core/tooling) as coupled until the closure of their dependents is classified.
5. Put the adjacency table/RAG in the audit doc. Example:

| From | To | Kind | Evidence |
| --- | --- | --- | --- |
| `<legacy>/apps/web` | `<legacy>/packages/contracts` | runtime | package.json dependency + `src` import |
| `<legacy>/packages/auth` | `<legacy>/packages/schema` | runtime | package.json dependency + schema import |

Read-only commands (adjust scope/patterns):

```bash
find . -name package.json -not -path '*/node_modules/*' -not -path '*/vendor/*' -not -path '*/dist/*' -maxdepth 4 | sort
rg -n "from ['\"]@<legacy-scope>/|import\\(['\"]@<legacy-scope>/" apps packages tooling 2>/dev/null
# graph source: parse workspace package.json workspaces globs + dependency fields; inspect imports for undeclared edges
```

### Stack target

Record the legacy version beside each Head Stack target and mark alignment work. Deviations need a product ADR.

| Area | Head Stack target | Legacy version / action |
| --- | --- | --- |
| Workspace/linker | Bun 1.4.3 workspaces + catalogs + isolated linker; Turborepo 2.11 | `<legacy>` → replace config/lockfile; no npm/pnpm/yarn lockfiles |
| Types | TypeScript 6.0.3 via `bun check --no-script` (`bun run type-check`) | align TS; never raw `tsc`/`npx tsc` |
| Lint/format | ESLint 10 via Bun `bun lint --no-script --type-aware` with local `@<scope>/config-eslint` presets (library/react/nextjs/nestjs on `@eslint/js` + `typescript-eslint`); Prettier `bun fmt .` (`@n0safe-labs/config-prettier`) | align TS/typescript-eslint; no raw `eslint` |
| Tests | Vitest 5.1.2 colocated `*.spec.ts`; API uses SWC metadata transform | port tests, drop path-coupled gates/baselines |
| API | NestJS 12 + Express 5 + oRPC 2.0.0-beta.46 + Zod 4; single `apps/api` | replace legacy tiers/BFF or custom servers |
| Auth | Better Auth 1.7.30 + Drizzle adapter pg + bearer plugin; `createHeadStackAuth`/`buildTrustedOrigins` | replace product-coupled auth factory; reimplement authz in product domain |
| Data | Drizzle ORM 1.0.0-rc.5 + drizzle-kit 0.31 + PostgreSQL 17; hand-written plain SQL migrations with ledger | do not carry legacy migration chain/journal/split-DB unless product-owned and justified |
| Web | Next.js 16.5.1 App Router + React 19.3 + Tailwind 4.3 + TanStack Query 5 + oRPC `OpenAPILink` | new web shell; port patterns/domain logic only |
| Mobile | Expo SDK 58 + Expo Router + React Native 0.88.2 + SecureStore bearer auth | new mobile shell; declare native permissions/plugins in `app.config.ts` |

### Authz / schema / routes map

| Area | Capture in Phase 0 | Target rule |
| --- | --- | --- |
| Auth | Providers/session/cookie/bearer, invite/SSO/2FA/admin doors, trusted origins, auth middleware and session resolution | Base `createHeadStackAuth` (email/password + bearer, `/api/auth`); product-specific authz lives in product packages/services, not a forked auth factory. Never carry backdoor/dev master tokens. |
| Authz | Roles/permissions/resources, grants/policies, ownership/sharing rules, audit/step-up | Map each protected action to a product rule/service check on `Actor { userId }`; never authorize in UI/controllers only. |
| Schema | DB engines, table list, ownership, migrations count/style, local/service split, FKs/cascades, sensitive data | Keep `authSchema` baseline; add product tables via new hand-written migrations under `packages/database/migrations/<timestamp>_<seq>_<slug>/migration.sql`; no 191-migration chain. |
| Routes/API | Every server/tier/BFF, ports, endpoint/procedure surface, error shapes, health/auth endpoints, background work | One NestJS `apps/api` on `3001`: `/api` oRPC contracts, `/api/auth`, `/api/health`; feature-first `controller → service → repository`; split only on measured operational need. |
| Web | Pages/domains, state/data fetching, auth/session gate, design system coupling, proxy assumptions | New `apps/web` on `3100`, same-origin `/api/[...path]` proxy; reuse conventions, not legacy pages/branding. |
| Mobile | Existing app? native capabilities, permissions, background tasks, token storage, map/location/contact/calendar/share needs | New `apps/mobile` Expo shell; documented Expo APIs; native capability matrix honest; app release required for native code. |

### Reuse / removal inventory (template)

Fill from the actual audit; the lineage examples show the expected decisions.

| Legacy area (lineage examples) | Decision | Head Stack target | Rationale / gate |
| --- | --- | --- | --- |
| Workspace/tooling conventions (Bun/Turbo/catalogs/isolated linker, org tooling) | Keep conventions / base | Base root config + local `@<scope>/config-eslint` | Generic engineering base only. |
| Platform apps: API tiers/BFF/shared, dashboard, setup, CLI, relay, MCP, docs app, examples/samples/archive | Delete | New `apps/api`, `apps/web`, `apps/mobile` shells | Product/platform-specific; do not drag the monolith. |
| 191-migration schema chain, local SQLite/service split | Delete; reimplement product schema | `@<scope>/database` baseline `authSchema` + fresh hand-written migrations | Avoid legacy chain/ownership registry; keep baseline in sync. |
| Product-specific auth factory/RBAC/invites/SSO/providers | Delete; port only reusable ideas | `createHeadStackAuth` + product authz in product packages/services | Generic auth factory only; no product policy in base auth. |
| Domain contracts/services (deployment/fleet/mesh/swarm/orchestrator/etc.) | Delete | New product domain models/contracts/engines if still needed | Reimplement product domain cleanly; no platform imports. |
| Legacy dashboard/UI package (mixed design system/setup wizard) | Pattern only / delete | `apps/web` + small product UI; base `@<scope>/ui` primitives (`cn`, `Button`, `Badge`) | Coupled to legacy contracts/branding. |
| Effect runtime bridge | Omit until needed | Plain NestJS DI + async services | Introduce per module only for concrete concurrency/resource need. |
| Plugin packages/marketplace/webhook adapters (Pinpoint lineage) | Leave behind unless product needs plugins | Product-owned plugin packages per [plugins guide](plugins.md) | Base ships no plugin code; decision record required. |
| Legacy docs/gates/CI matrix/Terraform/Dockerfiles | Delete | Base CI/compose/docs; product docs/CI | No legacy path/branding/secret drag. |
| Secrets, env files, real credentials | Never copy | Fresh `.env` from `.env.example`; secrets in env/secret store only | `.env` git-ignored; rotate/replace secrets. |

### Cleanup plan and no-monolith-drag checklist

- Delete unused apps, tiers/BFF, packages, migrations, providers, docs, CI jobs, Dockerfiles/compose, Terraform/scripts, baselines, samples/archive and legacy env files. Enumerate every removed path in the migration plan and cite the audit rationale.
- Remove legacy branding, names, package scope, database/container names and protected/impersonated service identifiers. Product code must not contain `@deployer/`, `@pinpoint/`, `com.pinpoint`, `pinpoint-` (case-insensitive) or other legacy remnants; docs/README/lineage are the exception for lineage notes. `bun run check:base` enforces the base remnants rule.
- Do not keep compatibility shims, alias exports, empty placeholder apps/tiers or "just in case" packages for deleted legacy paths.
- Do not copy legacy `.env`, secrets, private keys, tokens, fixtures with personal/customer data or screenshots/branding assets. Rotate any credential the legacy environment exposed.
- Keep `bun.lock` as the only lockfile; remove npm/pnpm/yarn lockfiles. Do not commit `vendor/`.
- Ensure every workspace is reachable and owned; no orphaned packages with `tsconfig` references or CI jobs pointing at deleted paths.

### Cleanup commands (after plan approval)

Use read-only checks first, then delete approved paths in small commits via the primary integrator. Destructive commands are examples only; primary integrator confirms paths before removal.

```bash
# inspect candidates and references before removing anything
git status --short
rg -n "@<legacy-scope>/|<legacy-brand>|<legacy-product>" apps packages tooling infra scripts .github package.json 2>/dev/null
# after approval, remove only enumerated paths from the migration plan (primary integrator performs commits)
```

### Stop conditions (Phase 0)

- Dependency closure of a candidate reusable package cannot be determined from manifests/imports.
- Legacy source lacks accessible schema/auth/route maps, or product requirements are too undefined to classify features.
- The only "reuse" path is copying a monolith/platform package wholesale or bypassing security boundaries.
- Legacy data migration risks (loss, PII, duplicates, rollback) are not understood.
- Real secrets/credentials are found: stop, do not copy them into audit docs; report redacted and rotate.

### Target layout mapping (base packages/apps)

After `init:product`, base names below are `@<scope>/*` in the product (upstream Head Stack uses `@head-stack/*`). Product additions use `@<scope>/*` and live beside these; base docs remain upstream references.

```text
apps/
  api/                    NestJS 12 + Express 5 + oRPC host; feature modules controller -> service -> repository
  web/                    Next.js 16.5.1 App Router + Tailwind 4.3 + TanStack Query 5 + oRPC OpenAPILink
  mobile/                 Expo SDK 58 + Expo Router + RN 0.88.2 + SecureStore bearer auth
packages/
  api-contracts/          oRPC contracts, Zod schemas, common errors (health/auth base + product contracts)
  auth/                   createHeadStackAuth, buildTrustedOrigins, HeadStackAuth, session helpers
  database/               createDatabase, authSchema, HeadStackDatabase, applyMigrations, listMigrationFiles;
                          product schema/migrations/repositories
  ui/                     cn, Button, Badge primitives (+ product UI components if shared)
tooling/
  config-eslint/          @<scope>/config-eslint presets: library, react, nextjs, nestjs
infra/
  docker/compose/         docker-compose.dev.yml (postgres:17-alpine, product-hash names)
scripts/
  check-base.ts           structural invariants (scope, docs/agents, remnants, lockfile, linker, turbo env)
  init-product.ts         branding/scope rename; protects upstream links; skips docs/agents/check scripts/lockfile
docs/
  architecture/           base-contract.md, stack.md (upstream) + product-*.md (product-owned)
  guides/                 base guides (upstream) + product guides if needed
  implementation-status.md, roadmap.md, decisions/   product-owned
.github/workflows/ci.yml  frozen install + check:base + lint + type-check + test + format:check + build
.opencode/agents/         9 upstream manager definitions
```

| Legacy component | Head Stack target | Migration action |
| --- | --- | --- |
| Legacy API tiers/BFF/shared core | Single `apps/api` with feature-first modules | Delete tiers/BFF; port only needed use cases into product modules/contracts; never copy shared platform core. |
| Legacy schema/migrations/auth factory | `@<scope>/database` + `@<scope>/auth` | Keep base `authSchema` baseline; add product tables/migrations; use `createHeadStackAuth`; product authz in product code. |
| Legacy contracts/domain services | `@<scope>/api-contracts` + product domain/engine packages | Reimplement domain contracts/Zod; drop platform contracts/services. |
| Legacy dashboard/web app/UI package | `apps/web` + `@<scope>/ui` primitives | Build new App Router UI using patterns (typed client, TanStack Query) not coupled pages/branding. |
| Legacy mobile/none | `apps/mobile` Expo shell | Build screens/adapters; declare config/permissions; device verification before native claims. |
| Legacy tooling/gates/CI/Docker | `tooling/config-eslint`, base CI/compose/scripts, product CI | Keep local eslint preset; replace path-coupled gates/CI/Docker; use base Postgres compose. |
| Legacy docs/guides/branding/secrets | Product docs + base docs retained | Delete legacy docs/branding/env secrets; add product docs; base docs only upstream. |

### Lessons from Deployer → Pinpoint

These failures/decisions shaped Head Stack; apply them instead of rediscovering them during migration.

| Lesson | What happened / rule |
| --- | --- |
| Config-eslint local wrapper + TS alignment | Org registry `@n0safe-labs/config-eslint` broke under Bun isolated linker (0.1.0 empty deps / `eslint/config`; 0.1.1 GitHub Packages 403) and TS 7 preview was rejected by `typescript-eslint@8`/Expo SDK 58 (expects TS ~6.0.3). Base keeps local `@<scope>/config-eslint` presets on `@eslint/js` + `typescript-eslint`, pins TypeScript 6.0.3 and uses `bun check --no-script` / `bun lint --no-script --type-aware`; never raw `tsc`/`eslint`. |
| Turbo strict env allowlist | Missing `HOME`/`BUN_INSTALL`/`TMPDIR` (and worker vars) in Turbo's strict mode broke Vitest 5 worker collection. Keep `globalPassThroughEnv`; add every new product env key read by tasks/builds to `globalEnv`/task `env`; root scripts filter `!@n0safe-labs/*`; no `dependOn` on `^test`/`^lint`/`^type-check`. |
| Isolated linker + Turbopack + vendor mirror | `linker = "isolated"` means no phantom hoisting: declare every dep per workspace. Next/Turbopack must resolve global-store realpaths (keep `turbopack.root` and add workspace packages to `transpilePackages`). Locally `bun run ws link on <name>` mirrors `@n0safe-labs/*` into git-ignored `vendor/` (real copies required by Turborepo); standalone clones resolve registry versions. |
| No Effect until needed | Deployer's Effect runtime (`Context.Service`/`static live`/nest-effect bridge) coupled to its authz/contracts. Use plain NestJS DI + async services; add Effect per module only for a concrete concurrency/resource need. |
| Single API instead of BFF/tiers | Deployer's 8 API tiers + BFF/shared core dragged platform coupling. Start with one modular `apps/api`; split only on measured operational need. Web uses same-origin proxy cookies; mobile uses bearer; both share oRPC contracts. |
| Hand-written migrations, no 191-migration chain | Deployer's 191 global migrations + local/service split were product-specific. Base uses `packages/database/migrations/<timestamp>_<seq>_<slug>/migration.sql`, `--> statement-breakpoint`, transactional custom migrator + ledger, baseline kept in sync with Drizzle schema, never edit applied migrations. |
| Generic auth factory | Deployer/Pinpoint auth factories carried product plugins/RBAC/policy. Base `createHeadStackAuth` keeps only email/password + bearer, Drizzle pg `authSchema`, `/api/auth`, deduped trusted origins, 30d/1d sessions; product-specific authz is product-owned and always intersects with plugin permissions. |
| Plugins are product guidance, not base code | Pinpoint's plugin stack was valuable lineage but task/location-specific. Base ships no plugin implementation; products add it only when needed per [plugins guide](plugins.md) and security decision records. |

## Phase 1 — Bootstrap clean base

Owner: `bootstrap-manager`; cleanup execution coordinated by `legacy-migration-manager` and primary integrator.

Entry: Phase 0 audit and migration plan approved; new product repo created from the Head Stack template per [Create a product](create-product.md) (do not copy legacy files wholesale).

Steps:

1. Initialize branding/scope with dry-run first; review every path:

```bash
bun run init:product <product-name> --title "<Product Title>" --scope @<scope> --dry-run
bun run init:product <product-name> --title "<Product Title>" --scope @<scope>
```

2. Link local org packages from the workspace and install (or rely on registry in standalone clones):

```bash
cd /Users/mathis/projects/workspace
bun run ws link on <name>
cd products/<category>/<name>
bun install
```

3. Create a fresh `.env` from `.env.example`; generate a new `BETTER_AUTH_SECRET` (`openssl rand -base64 32`, min 16 chars); never copy legacy secrets.
4. Delete the enumerated legacy paths; leave base docs/agents/scripts intact.
5. Start Postgres and apply the base migration baseline:

```bash
bun run db:up
bun run db:migrate
```

6. Validate:

```bash
bun run check:base
bun run check
bun run build
```

Exit criteria: clean base shell only; no legacy apps/packages/migrations/providers/secrets/branding; every legacy path either deleted or explicitly mapped to a future phase; `.env` present locally and untracked; baseline migration applied; `check:base`, `check`, `build` green; `docs/implementation-status.md` and `docs/decisions/0001-bootstrap.md` record bootstrap + cleanup.

Evidence: init dry-run output, created/deleted path list matching the migration plan, `db:migrate` output, fresh `.env.example` diff/doc, check/build outputs, bootstrap report.

Stop conditions: `check:base` fails on scope/remnants/docs; deletion is blocked by hidden coupling (return to audit); secrets would need copying; DB/env unavailable; the repo is not actually on the clean Head Stack template.

## Phase 2 — Domain model and schema

Owner: `backend-manager`; `explore` workers for legacy rule/data mapping.

Entry: Phase 1 green; Phase 0 domain/authz/schema maps approved; data migration needs documented.

Scope:

- Product-owned domain models and pure rules (e.g. `packages/domain`, Zod schemas; no I/O/framework in domain).
- Product tables in `@<scope>/database`; keep `authSchema` baseline; add hand-written/checked SQL migration dirs `packages/database/migrations/<timestamp>_<seq>_<slug>/migration.sql`; keep baseline in sync with Drizzle schema; repositories Drizzle-only under `packages/database`; never edit applied migrations.
- Preserve independent domain IDs/provenance fields if data can originate from plugins/imports/external providers later (see [plugins guide](plugins.md)); domain rows must not FK to plugin installations.
- If legacy data exists, write a data migration/verification plan: extract → transform → load → reconcile row counts/checksums, preserve IDs where needed, rollback/backup, cutover window, PII handling; do not import legacy migration history.

Commands (targeted; one at a time):

```bash
bun run --cwd packages/database test
bun run --cwd packages/domain test
bun run db:up
bun run db:migrate
bun run type-check
```

Exit criteria: domain schemas/rules tested; migrations apply from empty DB and rerun as no-op/skipped; Drizzle schema and SQL baseline aligned; data migration dry-run reconciled (if legacy data) with rollback plan; no legacy migration chain or platform schema; docs updated (`docs/architecture/product-domain.md` or equivalent, `docs/implementation-status.md`).

Evidence: schema/migration files, `db:migrate` applied/skipped output, domain/repository tests, reconciliation report, ADR for domain decisions.

Stop conditions: need to edit an applied migration or import legacy migration chain; data loss/reconciliation mismatch; schema leaks platform/authz concepts; unresolved entity ownership.

## Phase 3 — API, contracts, auth

Owner: `backend-manager`.

Entry: Phase 2 green; domain/schema contracts accepted; Phase 0 route/auth map available.

Scope:

- oRPC contracts + Zod input/output/errors in `packages/api-contracts` (or product contract modules); shared types consumed by web/mobile.
- Single NestJS `apps/api`: feature-first modules under `apps/api/src/modules/<feature>/` with `controller → service → repository`; controllers bind contracts and delegate; services own rules/authz/error mapping; repositories stay in database package.
- Auth via `createHeadStackAuth`, `buildTrustedOrigins`, `HeadStackAuth`; cookie auth for web via same-origin proxy, bearer for mobile; session resolved server-side; never accept client-supplied user IDs as authority. Product-specific authz checks in services/domain with `Actor { userId }`.
- Env additions in API Zod env schema and `turbo.json` `globalEnv`/task env; keep `/api/health`, `/api/auth`, `/api` on port 3001; CORS restricted to `WEB_ORIGIN`/`TRUSTED_ORIGINS`; security headers, rate limiting, no stack traces/secrets in errors.
- Do not introduce Effect or split API tiers/BFF without a documented measured need.

Commands:

```bash
bun run --cwd packages/api-contracts test
bun run --cwd apps/api test
bun run type-check
bun run dev:api
# smoke on a fresh DB: bun run db:up && bun run db:migrate
curl -fsS http://localhost:3001/api/health
```

Exit criteria: contracts validate inputs/outputs; API tests cover happy paths, validation, authz/ownership, error mapping, health/auth; live Postgres smoke works for health + sign-up/sign-in/me with cookie and bearer; env keys documented; no product logic in controllers; `check` targets green for affected workspaces; docs/capability matrix updated.

Evidence: contract + module tests, live curl smoke notes (commands/results, no secrets), env/route map, architecture/status docs.

Stop conditions: API tests only use in-memory fakes with no live DB smoke; authz enforced only in client; legacy shared/tier imports creep in; secrets in responses/logs; schema/contract drift.

## Phase 4 — Web

Owner: `web-manager`.

Entry: Phase 3 contracts/auth/API smoke green; web routes/flows mapped from Phase 0.

Scope:

- New Next.js App Router pages/components in `apps/web` (React 19.3, Tailwind 4.3, TanStack Query 5, oRPC `OpenAPILink`); auth gate/session gate; cookie auth through same-origin `/api/[...path]` proxy to `API_URL` (forwards cookies/set-cookie, `no-store`); `@<scope>/ui` primitives and product UI; loading/error/empty states and accessible controls.
- Reuse conventions from legacy dashboard if useful, never its pages/contracts/branding/state shape.
- Add workspace packages to `transpilePackages` in `apps/web/next.config.ts`; keep Turbopack root config if isolated linker symlinks require it.

Commands:

```bash
bun run --cwd apps/web test
bun run --cwd apps/web type-check
bun run dev:web
# smoke http://localhost:3100 (auth through proxy, core flows)
bun run build
```

Exit criteria: web tests/type-check/lint green; `build` succeeds; sign-up/sign-in/sign-out cookie flow works through `http://localhost:3100`; core product flows pass smoke; no legacy branding/remnants; capability/status docs updated.

Evidence: web tests + build output, proxy/auth smoke notes, route/flow map, docs updates.

Stop conditions: page depends on legacy server/BFF/contracts; proxy/session breaks; client-only authz; Turbopack/linker resolution failure; copied legacy UI/design system.

## Phase 5 — Mobile (when product has mobile)

Owner: `mobile-manager`.

Entry: Phase 3 API/auth bearer flow works; mobile capability/native needs mapped; Expo SDK 58 shell reviewed.

Scope:

- Expo Router screens in `apps/mobile/app/`; SecureStore bearer auth (sign-in returns token via `set-auth-token` header/body, store with `expo-secure-store`, attach `Authorization: Bearer <token>` to direct API calls via `EXPO_PUBLIC_API_URL`); platform adapters in `apps/mobile/src/platform`; `app.config.ts` identifiers/scheme/plugins/permissions.
- Use only documented platform APIs (e.g. expo-location/notifications/contacts/calendar/task-manager/sharing, react-native-maps); no private APIs or runtime-downloaded code.
- Expo Go cannot validate custom native modules; plan an Expo dev build (`bun run --cwd apps/mobile run:ios` / `run:android`). Native capabilities are only claimed after device/simulator verification; native plugins (if any) require a signed app release.
- Offline/outbox work belongs to Phase 7, not here.

Commands:

```bash
bun run --cwd apps/mobile test
bun run --cwd apps/mobile type-check
cd apps/mobile && npx expo config --type public
# dev build when native modules are involved:
bun run --cwd apps/mobile run:ios    # or run:android
bun run dev:mobile
```

Exit criteria: mobile tests/type-check green; Expo config resolves; live bearer sign-in/session/sign-out verified from a client (emulator/device as available); native permissions/plugins declared intentionally; capability matrix records verified vs untested platforms/dev-build status; docs updated.

Evidence: expo config output, tests, bearer smoke output, device/simulator verification notes per platform, capability matrix updates.

Stop conditions: requiring native modules without a dev-build/verification plan; missing permission strings/plugins; trying to load executable plugin code; unverified native claims; emulator/device API URL misconfigured without resolution (Android emulator uses `http://10.0.2.2:3001`; iOS simulator `http://localhost:3001`; physical device needs reachable LAN/HTTPS URL).

## Phase 6 — Plugins / remote integrations (only if needed)

Owner: `plugin-manager`.

Entry: needed product flows (Phases 2–5 as applicable) are working; product explicitly needs extensions/third-party integrations; decision records and closed catalogs approved per [plugins guide](plugins.md); trusted signing key management decided.

Scope: product-owned plugin packages, tables/migrations, API module, marketplace, web/mobile declarative UI, remote adapters. Base is not modified and ships no plugin code. Follow [plugins guide](plugins.md): manifests as data + permissions + declared contributions; no downloaded JS/native code in web/mobile; signed published-only installs; trusted keys from server config only; lifecycle/dependency/permission checks; event isolation; allowlisted backend adapters; webhook SSRF/HMAC/timeout controls; provenance preserved on uninstall; native capability requires app release.

Commands (targeted package tests; choose packages the product creates):

```bash
bun run --cwd packages/plugin-contracts test
bun run --cwd packages/plugin-permissions test
bun run --cwd packages/plugin-registry test
bun run --cwd packages/plugin-runtime test
bun run --cwd packages/plugin-sdk test
bun run --cwd apps/api test
bun run check:base
```

Exit criteria: all required tests from [plugins guide](plugins.md#required-tests) pass; registry/marketplace only lists verified published manifests; install/enable/upgrade checks enforced; lifecycle/permission/dependency/event isolation/webhook security/native gate tested; uninstall keeps domain data; product docs record decision/security model; base packages untouched.

Evidence: test reports mapped to the required-test checklist, security review notes, migration SQL, plugin architecture/security docs, capability matrix stating what is declarative/remote/native and untested.

Stop conditions: product doesn't actually need plugins (skip/YAGNI); requirement demands arbitrary plugin servers or downloaded executable code; no trusted key lifecycle; tests for trust/permissions/isolation/SSRF fail; implementation tries to live in base packages.

## Phase 7 — Offline / sync (only if needed)

Owner: `sync-manager`.

Entry: online core flows stable; explicit offline/multi-device/sharing requirement; conflict and data-ownership policy agreed.

Scope: product-owned sync package/client adapters, local cache/outbox, idempotency, conflict rules (version/updatedAt or domain-specific), retry/backoff, auth refresh, background sync; API sync contracts/endpoints; tests for queue/conflict/reconnect; mobile background constraints device-verified. Keep domain provenance/missing-plugin reads working offline.

Commands (targeted):

```bash
bun run --cwd packages/<sync-package> test
bun run --cwd apps/api test
bun run type-check
```

Exit criteria: offline/outbox/conflict/retry/idempotency/auth tests pass; sync protocol documented (product architecture doc); device background sync verified where claimed; capability matrix notes any untested platforms; docs/status/roadmap updated.

Evidence: protocol doc, tests, manual/device verification notes, capability matrix updates.

Stop conditions: no concrete offline requirement; undefined conflict/data-loss semantics; duplicate/lost write risks; background execution unverifiable on target platform.

## Phase 8 — Docs, hardening, release

Owner: `quality-docs-manager`; security/feature managers fix findings in their owned files; primary integrator runs final gates and releases.

Entry: all required build phases complete; no open critical security issues; docs drafts updated.

Scope:

- Product docs: `docs/implementation-status.md`, `docs/roadmap.md`, `docs/architecture/product-*.md`, `docs/decisions/`, product changelog/release notes. Base docs (`docs/architecture/base-contract.md`, `stack.md`, `docs/changelog.md`, `docs/lineage.md`, base guides) remain upstream; propose generic changes via `base-manager`.
- Capability matrix honesty: implement vs port vs planned/design-only; platform verification status; Expo Go vs dev build/device; untested platforms; limitations.
- Security review: secrets not committed, env defaults changed for release, strong `BETTER_AUTH_SECRET`, CORS/trusted origins, authz checks, Zod boundaries/no `any`/no `@ts-ignore`, plugin/webhook security if present, no downloaded plugin code.
- Complete [release checklist](release-checklist.md); CI parity; product semver tag/changelog; platform smoke.

Commands (final gates only by primary integrator; one at a time):

```bash
bun run check:base
bun run check
bun run build
bun run format:check
bun run lint
bun run type-check
bun run test
```

Plus live DB smoke / Expo checks / security review per [release checklist](release-checklist.md).

Exit criteria: all release checklist items checked or explicitly recorded unverified with reason; `check:base`, `check`, `build`, CI green; docs match implementation and limitations are honest; no secrets/remnants; product tag `vX.Y.Z` points at green commit; release notes published.

Evidence: completed release checklist, CI run link/status, tag/commit SHA, docs links, known limitations/waivers.

Stop conditions: any required gate red or unverified without an explicit no-go/waiver; docs claim unimplemented native/port capability; security or secret leak; base docs modified directly; version/tag mismatch.

## Manager handoffs

| Manager | Phase(s) | Owns / hands off |
| --- | --- | --- |
| Primary integrator | All integration | Dispatch, overlap resolution, final repo-wide gates, commits/pushes/tags/releases. |
| `legacy-migration-manager` | 0, cleanup oversight | Audit/mapping/cleanup plan and migration evidence; no source code edits in Phase 0; hands plan to bootstrap/backend/web/mobile. |
| `bootstrap-manager` | 1 | Clean template setup, `init:product`, workspace link, fresh env/DB baseline, first green run, bootstrap docs. |
| `backend-manager` | 2, 3 | Domain, schema/migrations, auth, contracts, API modules and tests. |
| `web-manager` | 4 | `apps/web` routes/components/tests; no API/contract changes unless assigned. |
| `mobile-manager` | 5 | `apps/mobile` screens/adapters/config/tests; device verification notes. |
| `plugin-manager` | 6 (if needed) | Product plugin packages, trust/lifecycle/security/tests/docs per plugins guide. |
| `sync-manager` | 7 (if needed) | Sync/offline packages, adapters, protocol/tests. |
| `base-manager` | Base changes/sync | Base contract/tooling/doc fixes upstream, base release review, sync guidance. |
| `quality-docs-manager` | 8 | Status/roadmap/capability matrix/release checklist evidence; files defects for owning managers instead of editing their code. |

Each manager launches only `explore` (read-only audit/verification) or `general` (implementation/tests) workers with disjoint files, explicit exclusions and the same report format. Managers/workers never commit or push.

### Handoff packet template

```text
Role: <manager-name>
Phase: <0..8>
Scope: <one paragraph objective>
Own: <exact files/dirs>
Exclude: <base docs, .opencode/**, other managers' files, legacy source in Phase 0>
Inputs: <audit/migration plan, contracts, schema, decisions>
Acceptance / exit criteria: <phase exit checks>
Commands: <targeted commands, one at a time; no final repo gate>
Stop conditions: <phase-specific stops>
Report: Status / Changed / Validated / Blocked / Commit plan
```

### Phase 0 audit report template

```text
Status: complete | blocked
Legacy source: <path @ commit/branch>
Inventory counts: apps N, packages N, tooling N, other N; workspace edges N; migrations N
Classification: base N, keep-convention N, port N, delete N, archive-read-only N
Highest blast radius: <packages> (why)
Target layout mapping: <doc path>
Cleanup/migration plan: <doc path>
Open risks/questions: <list>
Stop conditions hit: <none | list>
Evidence paths: <audit docs, graph table, maps>
Recommended next handoff: bootstrap-manager Phase 1
```

### Phase handoff/report template

```text
Phase: <N> — <name>
Status: pass | blocked
Entry criteria met: <yes/no + notes>
Files removed / added / adapted: <paths>
Validation: <command → outcome> (one workspace command at a time)
Data migration/reconciliation: <n/a | counts/checksum/rollback>
Open limitations/risks: <list>
Blocked / next owner: <manager + exact ask>
Commit plan: <proposed commits; primary commits only>
```
