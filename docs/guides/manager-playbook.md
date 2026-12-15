# Manager Playbook

Operating model: **primary → manager → worker (depth 2)**.

- Primary agent is program manager/integrator: dispatches managers, resolves overlap, runs final gates, commits/pushes.
- Managers live in `.opencode/agents/*.md` and are auto-discovered by OpenCode. This file is the index; don't add extra markdown to `.opencode/agents/`.
- Managers launch only workers via `subagent`: `explore` (read-only) or `general` (implementation/tests/fixes). Managers never launch managers.
- Managers and workers never commit or push. Primary owns commits/pushes.

Related: [Create a product](create-product.md) · [Development guide](development.md) · [Sync base updates](sync-base-updates.md) · [Release checklist](release-checklist.md)

## Managers

Invoke by agent name/OpenCode mention (e.g. `@backend-manager`) or via the `subagent` tool with `description` + `prompt` and that agent.

| Manager | Purpose | When to invoke | Owned areas |
| --- | --- | --- | --- |
| `base-manager` | Guard base contract, stack conventions, lineage, upstream sync. | Base-touching changes, contract extensions, changelog/tag, upstream review, sync propagation. | `docs/architecture/base-contract.md`, `docs/architecture/stack.md`, `docs/changelog.md`, `docs/lineage.md`, base release tags (`base-vX.Y.Z`), base-preservation review. |
| `bootstrap-manager` | Stand up new product from base. | Product creation, init, workspace link/catalog, env, DB, first green run, product docs scaffold. | Bootstrap verification, `docs/implementation-status.md`, `docs/roadmap.md`, `docs/decisions/`, product scaffold fixes. |
| `legacy-migration-manager` | Phase 0 legacy audit + migration plan. | Existing codebase/app/DB to migrate. | Legacy inventory, domain mapping, data migration plan, cutover/provenance docs under `docs/decisions/` and product architecture docs. |
| `backend-manager` | Domain, DB, contracts, API. | Architecture/domain/DB/API phase, contract/service/repo changes, auth, migrations, API tests. | `packages/domain` (if product adds), `packages/database`, `packages/auth`, `packages/api-contracts`, `apps/api`. |
| `plugin-manager` | Plugin platform features. | Product needs plugins/manifests/permissions/signatures. | Plugin contracts/packages, manifest signature verification, permissions/lifecycle, trusted keys config, plugin tests/docs. |
| `web-manager` | Web app. | Web phase, routes/UI/client/auth gate, web tests. | `apps/web`, web docs/architecture notes. |
| `mobile-manager` | Mobile app. | Mobile phase, Expo Router screens, native modules/permissions/build config, mobile tests. | `apps/mobile`. |
| `sync-manager` | Offline/local-first sync. | Product needs offline queues, sync protocol, conflict resolution, background sync. | Sync/offline packages and client sync adapters, sync protocol docs/tests. |
| `quality-docs-manager` | Quality, docs, release readiness. | Pre-release, docs sync, coverage/status updates, release checklist. | `docs/implementation-status.md` updates, product docs (`docs/guides/product-*`, product ADRs), release checklist evidence, test/quality audit fixes within assigned scope. |

Base docs under `docs/architecture/base-contract.md`, `docs/architecture/stack.md`, `docs/changelog.md`, `docs/lineage.md` are governed by `base-manager`; product managers add `docs/architecture/product-*.md` and product docs instead of editing base docs.

## Phases

| Phase | Manager | Trigger |
| --- | --- | --- |
| Bootstrap | `bootstrap-manager` | Always, after `init:product`. |
| Phase 0 legacy audit | `legacy-migration-manager` | Legacy source exists; before architecture. |
| Domain/DB/API | `backend-manager` | Always. |
| Web | `web-manager` | Always. |
| Mobile | `mobile-manager` | Product has mobile app. |
| Plugins | `plugin-manager` | Product needs plugins. |
| Offline/sync | `sync-manager` | Product needs offline/sync. |
| Quality/docs/release | `quality-docs-manager` | Before release and continuously for docs. |

## Dispatch template

```text
Role: <manager-name>
Scope: <phase objective, product name, one-paragraph context>
Own: <exact files/dirs this workstream may edit>
Exclude: <files/dirs owned by others; base docs; .opencode/agents/**>
Workers: <explore count/tasks, general count/tasks>
Validation: <targeted commands; one workspace command at a time; do not run repo-wide final gate>
Report format:
Status:
Changed:
Validated:
Blocked:
Commit plan:
```

OpenCode invocation:

```text
@<manager-name>
<prompt using the template>
```

or programmatic `subagent` call:

```js
subagent({
    description: "<phase> — <product>",
    agent: "<manager-name>",
    prompt: "<template filled in>",
})
```

Each manager uses its own `subagent` tool to launch workers; managers cannot call `subagent` for another manager.

## Worker selection

| Worker | Mode | Use for |
| --- | --- | --- |
| `explore` | Read-only | Inventory, audits, research, reading architecture/contracts, verification without edits. |
| `general` | Edit + test | Implementation, tests, focused fixes inside assigned ownership. |

Give each worker a disjoint file set, explicit exclusions and the same report format. In a manager report, workers only report upward; manager aggregates.

## Example dispatch prompts

Copy-pastable. Replace `<product>`, paths and details. All include scope, own, exclude, workers, report format.

### Bootstrap

```text
Role: bootstrap-manager
Scope: Verify bootstrap for product <product> in current repo. Confirm renamed scope/package ids (<scope>), workspace link state (vendor/), .env, Postgres, migrated baseline, API health, web load, and check:base/check/build readiness.
Own: docs/implementation-status.md, docs/roadmap.md, docs/decisions/0001-bootstrap.md only.
Exclude: base docs (docs/architecture/base-contract.md, docs/architecture/stack.md, docs/changelog.md, docs/lineage.md), .opencode/**, base scripts, application/package source code (report issues instead).
Workers: explore for verification inventory; at most one general worker for assigned product-doc fixes.
Validation: targeted commands only, one at a time; report commands and outcomes; do not commit/push.
Report format:
Status:
Changed:
Validated:
Blocked:
Commit plan:
```

### Backend

```text
Role: backend-manager
Scope: Implement <feature> end to end for <product>: Zod/oRPC contracts, Drizzle schema + hand-written SQL migration, Drizzle repository, Nest module (controller → service → repository), auth checks, error mapping, colocated Vitest specs.
Own: packages/api-contracts/**, packages/database/**, packages/auth/**, apps/api/**; product ADR docs/decisions/ for this feature.
Exclude: apps/web/**, apps/mobile/**, docs/architecture/base-*.md, docs/changelog.md, docs/lineage.md, .opencode/**, base tooling/package configs.
Workers: explore for existing contracts/schema/auth patterns; general workers split by contract+repo / API module+tests on disjoint files.
Validation: targeted package checks only, one workspace command at a time; run bun run check:base; do not run final repo-wide gate; do not commit/push.
Report format:
Status:
Changed:
Validated:
Blocked:
Commit plan:
```

### Plugin

```text
Role: plugin-manager
Scope: Add plugin support for <product>: published-manifest install checks, trusted key verification from config (never listing keys), permission grant/enforcement, plugin lifecycle, declared contributions, event-handler failure isolation, tests.
Own: product plugin packages/**, related contract additions in packages/api-contracts/**, plugin config keys in apps/api/src/config/env.ts, plugin docs.
Exclude: apps/web/**, apps/mobile/** (unless assigned a read-only integration fix), base docs, docs/changelog.md, docs/lineage.md, .opencode/**, vendor/**, bun.lock unless primary approved.
Workers: explore for base contract/security rules + plugin inventory; general for package/tests and API wiring in separate file sets.
Validation: targeted tests/type-check/lint only, one at a time; bun run check:base; do not commit/push.
Report format:
Status:
Changed:
Validated:
Blocked:
Commit plan:
```

### Web

```text
Role: web-manager
Scope: Build <feature> web UI for <product>: App Router route(s), TanStack Query + oRPC client usage via apps/web/src/lib/orpc.ts, auth gate respected, Tailwind 4 styling, component tests with Testing Library/jsdom.
Own: apps/web/**, web-related product docs only.
Exclude: packages/**, apps/api/**, apps/mobile/**, base docs, .opencode/**, docs/changelog.md, docs/lineage.md.
Workers: explore for routes/orpc/auth patterns; general workers split by route/pages vs components/tests on disjoint files.
Validation: targeted web tests/lint/type-check only, one at a time; do not run repo-wide gate; do not commit/push.
Report format:
Status:
Changed:
Validated:
Blocked:
Commit plan:
```

### Mobile

```text
Role: mobile-manager
Scope: Build <feature> mobile flow for <product>: Expo Router screen(s), SecureStore bearer auth, platform adapter usage under apps/mobile/src/platform, app.config.ts permissions/plugins as needed, tests/type-check respecting Expo constraints.
Own: apps/mobile/**.
Exclude: apps/web/**, apps/api/**, packages/api-contracts/** (request changes via report), base docs, .opencode/**, docs/changelog.md, docs/lineage.md.
Workers: explore for router/auth/platform patterns; general for screen + adapter changes on disjoint files.
Validation: targeted mobile type-check/tests only, one at a time; note Expo Go limits and dev-build requirement (expo run:ios / expo run:android) when native modules are involved; do not commit/push.
Report format:
Status:
Changed:
Validated:
Blocked:
Commit plan:
```

### Legacy migration

```text
Role: legacy-migration-manager
Scope: Phase 0 audit of legacy source at <legacy-path> for product <product>. Produce read-only inventory (screens, routes, data models, integrations, auth, background work), domain mapping, migration waves, data migration/verification plan, risks, cutover approach. No implementation edits in this phase.
Own: audit/mapping docs only (docs/decisions/ and product architecture docs assigned by primary); no source code.
Exclude: apps/**, packages/**, base docs, docs/changelog.md, docs/lineage.md, .opencode/**, legacy source itself.
Workers: explore only for audit/inventory; no general workers unless primary asks for doc drafting.
Validation: cite inspected paths; no edits; do not commit/push.
Report format:
Status:
Changed:
Validated:
Blocked:
Commit plan:
```

### Quality / docs / release

```text
Role: quality-docs-manager
Scope: Prepare <product> for release: verify docs match implemented capabilities (no ports marked as native features), update docs/implementation-status.md and product docs/roadmap.md, collect release-checklist evidence, file defects for owning managers instead of editing their code.
Own: docs/implementation-status.md, docs/roadmap.md, product docs/** and docs/decisions/ updates; no app/package source.
Exclude: packages/**, apps/**, base docs (docs/architecture/base-contract.md, docs/architecture/stack.md, docs/changelog.md, docs/lineage.md), .opencode/**, scripts/**, lockfiles.
Workers: explore for verification/doc audit; general only for assigned doc edits.
Validation: targeted checks one at a time; primary runs final bun run check; do not commit/push.
Report format:
Status:
Changed:
Validated:
Blocked:
Commit plan:
```

### Sync / base (short prompts)

```text
Role: sync-manager
Scope: Design/implement offline + sync for <feature> in <product>: local store, mutation queue, conflict rules, background sync, mobile/web adapters, tests, protocol doc.
Own: sync packages/clients and sync product docs assigned by primary.
Exclude: unrelated features, base docs, .opencode/**, docs/changelog.md, docs/lineage.md.
Workers: explore for data flow/conflict constraints; general for disjoint package/adapter/test files.
Validation: targeted tests only, one at a time; do not commit/push.
Report period/format: Status / Changed / Validated / Blocked / Commit plan.

Role: base-manager
Scope: Review/implement <base change> for Head Stack base contract; ensure no product domain; update base docs/changelog/lineage and tag plan.
Own: docs/architecture/base-contract.md, docs/architecture/stack.md, docs/changelog.md, docs/lineage.md, base tooling/contracts as assigned.
Exclude: product-specific docs/code, .opencode/**, lockfiles unless approved.
Workers: explore for contract impact + downstream sync; general for base implementation/docs on disjoint files.
Validation: targeted base checks only; do not commit/push.
Report format: Status / Changed / Validated / Blocked / Commit plan.
```

## Rules

### Ownership and parallelism

- One file has one owner at a time. Parallel workstreams get disjoint files/dirs.
- Never edit files outside your assignment. Hit an out-of-scope bug? Report it in `Blocked` / `Changed` notes instead of editing.
- Primary resolves overlaps; keep at most two or three active managers.
- Workers edit only files delegated by their manager.

### Validation memory budget

- Run one workspace validation command at a time. Never parallelize repo-wide Turbo runs or loops of per-package Turbo checks.
- Workers/managers run targeted checks (single package/workspace).
- Only the primary integrator runs the final repo-wide gate: `bun run check` (plus `bun run build` when relevant).
- Never raw `tsc`, `eslint`, `npx tsc`; use workspace scripts (`bun run type-check`, `bun run lint`, `bun run test`, `bun run check`).

### Git and reporting

- Managers and workers never commit, push, rebase or change git history. Primary performs commits/pushes.
- Every manager report uses exactly:

```text
Status: <done | partial | blocked>
Changed: <files created/modified/deleted, grouped by worker>
Validated: <commands run + exact results>
Blocked: <issues, out-of-scope findings, decisions needed>
Commit plan: <proposed commit list with type(scope), summary, files>
```

- Report out-of-scope problems; don't fix them silently.
- Docs updates: implementation/status/roadmap/decisions stay true to code. Never claim a port/interface is an implemented native feature; mark it in the capability matrix.
- Security non-negotiables: validate external boundaries with Zod; verify manifest signatures against config trusted keys (never listing keys); only published manifests install; revoke permission disables plugin; uninstall refuses while enabled dependents exist; isolate event-handler failures; never load downloaded JS/native code in web/mobile.

## Keeping the base clean

Base = Head Stack generic platform. Product = domain, apps, schemas, docs. Base-touching changes require `base-manager` review; propagate with [sync-base-updates.md](sync-base-updates.md).

Decision tree:

1. Does it apply to every product / is it a base capability? → Base (`N0SAFE-LABS/head-stack`), via `base-manager`. Then sync into product.
2. Is it product-specific (domain, schema, routes, screens, product docs)? → Product repo only.
3. Is it a shared contract change? → Extend contracts backward-compatibly (optional fields/errors/new procedures) via `base-manager`; don't fork base packages or copy-paste into product.
4. Unsure? → Ask `base-manager` before editing base files.

Rules:
- Extend contracts, don't fork. Product packages (`@<scope>/*`) wrap/extend; they don't clone `@head-stack/*` base packages.
- Product code lives in product apps/packages/docs: `docs/implementation-status.md`, `docs/roadmap.md`, `docs/decisions/`, `docs/architecture/product-*.md`. Base docs stay upstream references.
- No product domain in base files, base contracts, or base docs.
- Base changelog/tag/lineage (`docs/changelog.md`, `docs/lineage.md`, tag `base-vX.Y.Z`; current base `base-v1.0.0`) only via `base-manager`.
- Base preservation check (`bun run check:base`) must stay green.
- Validate with `base-manager` when a change touches root tooling, shared packages, `check-base.ts`, or contracts.

## Primary commit plan format

Primary collects manager `Commit plan` proposals, dedupes/orders them, then commits after final gates.

```text
Commit plan:
1. feat(api): add things contract, schema and module — packages/api-contracts/src/things.contract.ts, packages/database/src/schema/things.ts, packages/database/migrations/20261215120000_001_things/migration.sql, apps/api/src/modules/things/**
2. feat(web): add things page — apps/web/src/app/(app)/things/page.tsx
3. docs(product): record things decisions and status — docs/decisions/0002-things.md, docs/implementation-status.md
Gates: bun run check:base && bun run check && bun run build
Notes: protected upstream refs intact; no base-contract files changed
```

When base files change, base-manager's report must list the base commit/changelog/tag plan separately; product sync commits follow [sync-base-updates.md](sync-base-updates.md).
