# Lineage: Deployer → Pinpoint → Head Stack

Head Stack is the third step in an extraction chain. Each step kept only what the next layer could reuse.

```text
Deployer (N0SAFE-LABS/deployer@rewrite-v3)
   product monolith: 73 workspaces, 8 API tiers + BFF, 191 migrations, Effect, deployment domain
        │  extraction: keep engineering conventions, drop Deployer product/platform
        ▼
Pinpoint (products/internal/pinpoint)
   product repo: task/location/plugin domain on a single API + Next web + Expo mobile
        │  extraction: keep reusable generic base, drop task/location/plugin domain
        ▼
Head Stack (N0SAFE-LABS/head-stack, tag base-v1.0.0)
   generic base: Bun/Turbo workspace, API/web/mobile shells, base packages, tooling, scripts, docs, agents
```

## Step 1 — Deployer monolith

Deployer was a complete deployment platform monolith: 73 workspaces, 17 apps, 52 packages, ~308 internal dependency edges, 8 NestJS API tiers (`bff`, `health`, `identity`, `project`, `runtime`, `fleet`, `node-agent`, `orchestrator`) plus `@deployer/shared`, a Next.js dashboard (139 pages, 61 domains), 191 hand-written global migrations (plus local SQLite), Effect 4 runtime (`Context.Service`/`static live`), RBAC/invites/SSO auth, mesh/swarm/orchestrator/node-agent packages, Terraform/relay/CLI/SDK pipelines and Deployer-specific gates.

The Phase 0 audit found the shared core (`apps/api/shared`) coupled to Deployer schema/auth/contracts/env with missing imports; reusing it would drag the deployment platform into any new product. The 191-migration schema, tiered service topology and Deployer access catalog were not reusable boundaries.

**Removed going to Pinpoint:** all Deployer apps/packages/schema/migrations/auth factory/contracts, 8 API tiers + BFF, dashboard/setup/CLI/relay/MCP apps, Dockerfiles/Traefik/Swarm, Deployer gates/CI matrix, Deployer docs/branding. Deployer itself remains untouched as its own product repo.

**Preserved as conventions:** Bun workspaces + catalogs + isolated linker, Turborepo, TypeScript/Bun lint/format/test conventions, NestJS feature-first `controller → service → repository`, oRPC + Zod contracts, Drizzle + PostgreSQL, Better Auth + bearer plugin, hand-written SQL migrations, TanStack Query + oRPC `OpenAPILink`, colocated Vitest specs.

## Step 2 — Pinpoint product extraction

Pinpoint was built as a new product repo in the N0SAFE-LABS workspace (`products/internal/pinpoint`) from the Deployer clone: one clean NestJS API, a new Next.js web app, a new Expo mobile app, and product packages (domain, task engine, location/notification engines, providers, plugin permissions/contracts/registry/runtime/SDK, database, auth, api-contracts, ui). It added the location-first, plugin-driven task domain and its plugin architecture/security model.

The plugin work proved a reusable **pattern** but is product-domain code: manifest/data/permission/signing/lifecycle design is specific to Pinpoint's task/location product, not generic base. The task/lists/places/maps domain, plugin packages and adapters, task/location screens, and product schema belong to Pinpoint.

**Removed going to Head Stack:** all Pinpoint product domain (tasks/lists/categories/people/places, task/location/notification engines, provider packages, plugin-* packages, marketplace, webhook adapter, task/map/settings screens, product schema/migrations, product auth plugins/RBAC). Pinpoint remains its own product repo.

**Preserved as base:** the generic shells and minimum packages that carry no product semantics — auth factory with core auth schema, database client + migrator, health/auth contracts, minimal UI primitives, env/auth proxy wiring, mobile bearer/theme/platform shell, local ESLint presets, workspace scripts, CI/compose, plus new base governance (`check-base`, `init-product`, docs, 9 manager agents).

## Step 3 — Head Stack as the default base

Head Stack replaces Deployer as the default starting point for new N0SAFE-LABS products because:

- **Deployer is a product, not a base.** Starting from it inherits a deployment platform's 73 workspaces, tier topology, 191 migrations, authz catalog and CI assumptions; the audit showed cleaning it is harder than starting clean.
- **Pinpoint is also a product.** It carries tasks/location/plugins domain that most products do not want.
- **Head Stack is generic.** It has zero product domain, a small 4-package base, three minimal app shells (`api`, `web`, `mobile`), one-command rebrand (`init:product`), invariant enforcement (`check:base`), documented extension paths (plugins) and manager playbook. New products start from a clean, validated foundation and pull future base changes by `base-vX.Y.Z` tags.

## Lessons carried forward

- **Local ESLint wrapper over org registry package.** Deployer shipped Deployer-specific wrappers plus an org preset. Pinpoint found `@n0safe-labs/config-eslint@0.1.0` broke under Bun's isolated linker (empty deps / `eslint/config` resolution) and `0.1.1` hit a GitHub Packages billing 403. Keeping a small local `tooling/config-eslint` (`@head-stack/config-eslint` flat presets on `@eslint/js` + `typescript-eslint`, with library/react/nextjs/nestjs presets) keeps lint working standalone and lets products extend local presets instead of being blocked on org releases.
- **TypeScript version alignment.** Deployer tracked a TS 7 preview. `typescript-eslint@8` rejects TS 7 and Expo SDK 58 expects TS ~6.0.3, so the base pins TypeScript 6.0.3 in catalogs and uses Bun's native `bun check --no-script` as the type checker rather than raw `tsc`.
- **Turbo strict env allowlist.** `globalPassThroughEnv` must include `HOME`, `BUN_INSTALL`, `TMPDIR` (plus worker/NODE_OPTIONS vars) or Vitest 5 under Bun fails worker collection when spawned by Turbo. Tasks must not `dependOn` `^test`/`^lint`/`^type-check` because linked org vendor workspaces are filtered out, and root scripts filter `@n0safe-labs/*`.
- **Isolated linker + vendor mirror.** `bunfig.toml` uses `[install] linker = "isolated"`. Products consume `@n0safe-labs/*` org packages by version; locally `ws link` copies the needed transitive closure into a git-ignored `vendor/` directory (real files, not symlinks) because Turborepo rejects workspaces outside its root and canonicalizes symlinks. Standalone/CI clones have no `vendor/` and resolve from the registry.
- **Single API instead of tiers/BFF.** Start with one modular NestJS API; split on measured operational need. Web talks to it through a same-origin `/api/*` proxy (cookies), mobile directly with a SecureStore bearer token. Shared oRPC contracts keep both clients typed.
- **No Effect until needed.** Effect added coupling in Deployer; plain NestJS DI + async services is the base default. Introduce Effect per module only for a concrete concurrency/resource need.
- **Hand-written SQL migrations.** Deployer's 191 no-journal migrations were product-specific. Base keeps a plain folder convention `migrations/<timestamp>_<seq>_<slug>/migration.sql`, a baseline auth migration, `--> statement-breakpoint` statement splitting, and a simple transactional migrator with a migration ledger table. No generated journal; tests cover the runner.
- **Generic Better Auth factory.** Deployer and Pinpoint auth factories carried product plugins and policy. Base `createHeadStackAuth({ db, secret, baseURL, trustedOrigins?, webOrigin? })` keeps only email/password + bearer, Drizzle pg `authSchema`, `/api/auth`, deduped trusted origins and 30d/1d sessions. Products extend auth in product code.
- **Plugin security rules stay mandatory.** Extracted from Pinpoint's plugin security model and kept as product guidance (`docs/guides/plugins.md`, owned by `plugin-manager`): plugins are data + permissions + declared contributions; never execute downloaded JS/native code in web/mobile; verify manifests against configured trusted keys (never listing-supplied keys); only `published` manifests install; compatibility/dependency/native-capability/permission checks at install/enable; revoking a required permission disables plugin; uninstall refuses while enabled dependents exist; event handler failures isolated; backend-only secrets and allowlisted remote adapters; task data independent of plugin installs.

## Explicitly not carried over

- Deployer: 8 API tiers + BFF, `@deployer/shared`, 52 packages, 191 migrations, Effect runtime bridge, Deployer auth factory/RBAC/invites/SSO, dashboard/setup/CLI/relay/MCP apps, Docker/Swarm/Traefik/relay/CLI/SDK release pipelines, Terraform/CI matrix, Deployer-specific gates/baselines, Deployer docs/branding.
- Pinpoint: task/list/category/person/place domain, task/location/notification engines, map/navigation/contacts/calendar providers, plugin permissions/contracts/registry/runtime/SDK/marketplace/webhook adapter, task/map/settings product screens, product schema/migrations, product auth plugins.
- Neither: product names, `@deployer/*` or `@pinpoint/*` imports, product env keys, product branding. Head Stack keeps only generic base code and mentions lineage only in docs.
