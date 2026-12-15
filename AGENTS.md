# AGENTS.md — Head Stack

Normative operating rules for agents working in Head Stack or in a product created from it. Read this file first; it applies to every workspace app/package and to every manager and worker.

## Read order

1. This file (`AGENTS.md`).
2. [`docs/architecture/base-contract.md`](docs/architecture/base-contract.md) — what belongs in the base vs the product, base invariants, public package contracts.
3. [`docs/architecture/stack.md`](docs/architecture/stack.md) — runtime architecture, env, ports, build/dev model.
4. [`docs/guides/manager-playbook.md`](docs/guides/manager-playbook.md) — hierarchy, dispatch templates, reporting format.
5. Task-relevant guide under `docs/guides/` (`create-product`, `development`, `sync-base-updates`, `migrate-legacy-product`, `plugins`, `release-checklist`).
6. Nearest `AGENTS.md` in the target workspace (if present), then the workspace `package.json` and relevant source.

## Base contract invariants

- Workspace package names use the root-derived scope `@<rootName>/`: `@head-stack/` in the base, the product scope after `bun run init:product` (e.g. `@product/`). Never mix scopes in one repo.
- Generic base contains **no product domain code**: no tasks, lists, places, maps, marketplace or plugin implementation, no product tables or product screens in the base.
- No Deployer or Pinpoint remnants anywhere in apps, packages, tooling, infra or root configs: `@deployer/`, `@pinpoint/`, `com.pinpoint`, `pinpoint-` (case-insensitive). Docs/README/AGENTS/lineage are the only places allowed to discuss lineage.
- Scope rename happens only through `bun run init:product`; do not hand-rename packages or edit protected upstream links (`N0SAFE-LABS/head-stack`, `N0SAFE-LABS/headstack`, `head-stack.git`).
- Product-specific code extends base contracts in product-owned packages/apps; it must not fork base packages silently. Generic improvements belong in the base via `base-manager`, with a [`docs/changelog.md`](docs/changelog.md) entry and base version bump/tag `base-vX.Y.Z`.
- Do not add or change package managers: Bun workspaces + catalogs + `bun.lock` only. No `package-lock.json`, `pnpm-lock.yaml` or `yarn.lock`.
- Keep Turborepo strict env rules: `globalPassThroughEnv` includes `HOME`, `BUN_INSTALL`, `TMPDIR`; no task `dependOn` on `^test`, `^lint` or `^type-check` (vendor/org workspaces are not product workspaces).
- Root scripts filter out `@n0safe-labs/*` vendor/org packages; keep that filter when adding scripts.
- No new dependencies when stdlib or an existing dependency covers it.
- Structural invariants are enforced by `bun run check:base` (`scripts/check-base.ts`): required docs/agents/scripts, workspace globs, isolated linker, Turbo env, forbidden remnants, no legacy tier layout and consistent package scope. Never weaken or bypass the check to make a change pass.

## Product repository boundaries

- Products are separate repos cloned under `/Users/mathis/projects/workspace/products/<category>/<name>`. They own their product code, schema tables, contracts, screens, docs (`docs/architecture/*`, `docs/implementation-status.md`) and tests.
- Product code may extend base contracts/packages; generic base fixes or API changes are requested from/owned by `base-manager` in the base repo, then synced per [`docs/guides/sync-base-updates.md`](docs/guides/sync-base-updates.md).
- Document product-specific behaviour and deviations in product docs (`docs/architecture/*`, decisions) rather than editing generic base behavior ad hoc.
- Never commit secrets, tokens, private keys, real `.env` files or customer data. `.env.example` documents required variables only.

## Security and trust boundaries

- Every external boundary validates with Zod: API inputs/outputs, plugin manifests, webhooks, provider payloads, env, auth responses. No `any`, no `@ts-ignore`.
- Auth uses `createHeadStackAuth` (`email/password` + bearer plugin at `/api/auth`). Web uses same-origin cookie proxy; mobile uses SecureStore bearer token. Never accept client-supplied user IDs as authority.
- Keep error responses free of stack traces/secrets; map errors at the API boundary.
- Plugin security non-negotiables (when a product adds the plugin extension path; see [`docs/guides/plugins.md`](docs/guides/plugins.md)): plugins are data + permissions + declared contributions; never execute downloaded JavaScript/native code in web or mobile; verify manifest signatures against configured trusted keys, never keys supplied by a listing; only `published` manifests install; install/enable checks platform, app/API version, native capability availability, dependencies and required permission grants; revoking a required permission disables the plugin; uninstall refuses while enabled dependents exist; event handler failures are isolated; task/domain data stays independent of plugin installs.
- Device/native verification honesty: an Expo adapter or port is not a verified native feature. Claim device behaviour only after a physical device/simulator check, and clearly mark ports, interfaces and untested capabilities as such in docs/capability matrices.

## Validation

- Run one workspace validation command at a time. Host memory is limited; never run parallel repo-wide loops.
- Use package scripts, never raw `tsc`, `eslint` or `npx`:
  - `bun run type-check` (runs `bun check --no-script` per workspace)
  - `bun run lint` / `bun run lint:fix` (Bun built-in linter, type-aware)
  - `bun run test` (Vitest 5, colocated `*.spec.ts`)
  - `bun run format` / `bun run format:check` (Prettier via `bun fmt`)
  - `bun run check:base` (base invariants only)
  - `bun run check` (base check + lint + test + type-check; final gate)
  - `bun run build`
- Only the primary integrator runs the final repo-wide gate once.
- Managers and workers never commit or push. Only the primary agent commits and pushes after validating and integrating reports.

## Hierarchy and managers

- Default operating model is hierarchical subagents, max depth 2 (primary → manager → worker). Managers dispatch `explore` or `general` workers with a disjoint workstream; managers never launch managers, never commit or push.
- Primary is program manager: defines scope/files/constraints/report format per manager, runs at most two or three active managers, resolves overlaps, runs final gates, commits/pushes.
- 9 managers live under `.opencode/agents/`:
  - `base-manager` — generic base changes, invariants, base versioning/changelog
  - `bootstrap-manager` — product creation from template (`init:product`, catalog, install, first checks)
  - `legacy-migration-manager` — Phase 0 audit and migration of legacy products
  - `backend-manager` — API, contracts, database, auth
  - `plugin-manager` — product-owned plugin architecture, permissions, security, lifecycle
  - `web-manager` — Next.js web app shell and features
  - `mobile-manager` — Expo mobile shell, native adapters, device verification
  - `sync-manager` — sync base updates and product integration
  - `quality-docs-manager` — tests, validation, docs, implementation status, release checklist
- Trivial work (one command, one short read, one-line answer) may be done directly. Anything multi-step uses manager dispatch with scope, owned/excluded files, constraints and report format defined up front; see [`docs/guides/manager-playbook.md`](docs/guides/manager-playbook.md) and `.opencode/agents/*.md`.
- Dispatch contract per manager: scope, files owned, files excluded, constraints, validation, report format. Never let two managers own the same files; keep at most two or three active managers; managers launch `explore`/`general` workers only (no nested managers) and assemble their results.
- Manager report format: status, files changed, validation run, blockers, commit plan. Only the primary commits/pushes after integrating reports and running final gates.
- Worker boundaries: read-only `explore` workers audit/research/verify without edits; `general` workers implement focused changes and tests inside their assigned files. Workers report exact files and commands run; they never commit, push, or edit outside their assignment.
- Escalate cross-workstream conflicts (base contract, shared config, lockfile, root scripts, docs ownership) to the primary instead of editing peer-owned files.

## Workflow rules

- Keep the repo buildable after each change; work in small coherent steps that pass their workspace checks before moving on.
- Read before editing: check the target workspace `package.json`, existing patterns, and tests; treat unfamiliar files/changes as potential user or peer work and investigate before overwriting.
- Prefer deletion and reuse over new code: stdlib or an existing dependency before adding packages; one line before an abstraction; no boilerplate/factories/config for values that never change.
- Feature-first NestJS modules: `controller → service → repository`; controllers bind contracts and delegate; services own rules; repositories own Drizzle. Domain logic lives in product packages, never controllers or UI.
- Use the existing dependency catalogs in root `package.json`; no new package manager, no Turborepo replacement, no extra lockfiles.
- Every base or product change that alters architecture, implemented capabilities, env vars, scripts or contracts updates the matching docs and `docs/implementation-status.md` in the same change.
- When migrating or bootstrapping a product, follow the matching guide (`migrate-legacy-product`, `create-product`, `sync-base-updates`) and record Phase 0 audit/decisions before deleting or rewriting legacy code.
- Run `bun run init:product` only on a fresh template checkout; never use it to rename an existing product.

## Definition of done

- Code builds and workspace checks for touched packages pass (`type-check`, `lint`, `test`; `format:check` where relevant); `bun run check` passes before the primary finishes.
- New non-trivial logic has a colocated `*.spec.ts` test; bug fixes include a regression test; plugin/security boundaries have rejection tests.
- External inputs are Zod-validated; no `any`, no `@ts-ignore`, no stack traces/secrets in responses.
- Docs updated (`docs/architecture/*`, `docs/implementation-status.md`, changelog for base changes); platform ports/interfaces marked honestly as ports/untested.
- No forbidden remnants, no secrets, no unrequested dependencies, no package manager/lockfile drift; `bun run check:base` passes.
- Changes stay inside owned files; overlaps or blockers are reported to the primary before merging.

## Validation and memory budget

- Host memory is limited: one workspace validation command at a time, no parallel repo-wide loops, no raw `tsc`/`eslint`/`npx`. Use package scripts.
- Typical per-workspace loop: `bun run type-check` → `bun run lint` → `bun run test` (one at a time); `bun run check` is the final gate run once by the primary.
- If a command fails for environmental reasons (missing Postgres, no device, no network/token), report it as a blocker; do not mark it passed or weaken checks.

## Conventions

- Formatting: Prettier (`@n0safe-labs/config-prettier`): `tabWidth: 4`, no semicolons, single quotes, `es5` trailing commas; `bun run format`.
- Linting: local `@head-stack/config-eslint` presets (`library`, `react`, `nextjs`, `nestjs`) via Bun's built-in linter (`bun lint --no-script --type-aware`).
- TypeScript: strict, `noUncheckedIndexedAccess`, `noImplicitOverride`; workspace packages are source-first (`exports` point at `src/index.ts`).
- Tests: Vitest 5, colocated `*.spec.ts`; API decorator tests use the SWC metadata transform (`unplugin-swc`). Plugin lifecycle, permission enforcement, signature verification, task-domain rules (when present) and provider builders require tests.
- Database: schema and repositories live in `packages/database`; migrations are plain SQL under `packages/database/migrations/<timestamp>_<seq>_<slug>/migration.sql` applied by the package migrator. Keep the baseline migration in sync with the Drizzle schema. `DATABASE_URL` is the only connection string.
- Feature-first modules: `controller → service → repository`; controllers bind contracts and delegate; services own rules; repositories do Drizzle only. Domain logic belongs in packages, never UI or controllers.
- One concept per folder; avoid `a/a/` nesting; deep imports from package sources are fine via package exports.
- Package manager stays Bun; use existing dependency catalogs in root `package.json` (do not replace Turborepo or add a package manager).

## Documentation duties

- Update `docs/architecture/*` and `docs/implementation-status.md` when architecture or implemented capabilities change.
- Never claim a port/interface is an implemented native feature; record it in the capability matrix with honest status.
- Base changes update `docs/changelog.md` and follow the versioning/breaking-change policy in `docs/architecture/base-contract.md`.
- Product decisions/deviations belong in product docs; keep guides accurate to the actual scripts and paths.
