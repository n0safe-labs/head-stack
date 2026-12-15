# Head Stack

Head Stack is the **N0SAFE-LABS default base for new products**. It is a GitHub template repository (`N0SAFE-LABS/head-stack`, base tag `base-v1.0.0`): a generic Bun/Turborepo workspace with NestJS API, Next.js web and Expo mobile shells, shared base packages, local lint/tooling configs, database baseline, Docker dev Postgres, CI, agent guides and docs scaffolding.

Head Stack contains **no product-domain code**. No tasks, lists, places, maps, plugin implementation or marketplace. Product features are added in the product repo after `bun run init:product`.

## What is included

| Layer | Stack |
| --- | --- |
| Workspace | Bun 1.4.3 workflows, catalogs and isolated linker; Turborepo 2.11 |
| Language/tooling | TypeScript 6.0.3 (`bun check --no-script`); ESLint 10 via Bun built-in linter (`bun lint --no-script --type-aware`) with local `@head-stack/config-eslint` presets (library / react / nextjs / nestjs on `@eslint/js` + `typescript-eslint`); Prettier via `bun fmt` + `@n0safe-labs/config-prettier`; Vitest 5.1.2 |
| API (`apps/api`) | NestJS 12, Express 5, oRPC 2.0.0-beta.46, Better Auth 1.7.30, Drizzle ORM 1.0.0-rc.5, drizzle-kit 0.31, pg / PostgreSQL 17, Zod 4 |
| Web (`apps/web`) | Next.js 16.5.1 App Router, React 19.3, Tailwind 4.3, TanStack Query 5, oRPC `OpenAPILink` |
| Mobile (`apps/mobile`) | Expo SDK 58, Expo Router ~58.1, React Native 0.88.2, SecureStore bearer auth, base sign-in/tabs shell. Native modules (maps/location/notifications/contacts/calendar/background tasks) are added by the product per the mobile guide |

Base packages: `@head-stack/api-contracts`, `@head-stack/auth`, `@head-stack/database`, `@head-stack/ui`. Local lint presets: `@head-stack/config-eslint` in `tooling/config-eslint`.

## What it is not

- Not a product. It ships no product schema, repositories, contracts, screens or native features beyond the generic auth/health shell.
- Not a plugin implementation. The plugin architecture (declarative/remote/native manifests, permissions, signing, lifecycle) is an extension path owned by the product's `plugin-manager`; see [`docs/guides/plugins.md`](docs/guides/plugins.md).
- Not a Deployer or Pinpoint checkout. Lineage is recorded in [`docs/lineage.md`](docs/lineage.md); product code must contain no `@deployer/` or `@pinpoint/` remnants.

## Create a new product

Run from the N0SAFE-LABS workspace (`/Users/mathis/projects/workspace`). Head Stack is the workspace default product template.

```sh
# Default: one command creates the repo from the template, clones it,
# runs init:product and installs dependencies. Add --local to link org packages.
bun run new:product <name> --title "Product Title"
bun run new:product --dry-run <name> --title "Product Title"   # preview only

# Then add the catalog entry (products/<name>.json in N0SAFE-LABS/catalog PR),
# configure and validate:
cd products/internal/<name>
cp .env.example .env
bun run db:up
bun run db:migrate
bun run check:base
bun run check
```

See workspace [`docs/NEW-PRODUCT.md`](../../../docs/NEW-PRODUCT.md) for options (`--category`, `--public`, `--local`, `--no-install`) and troubleshooting.

Manual fallback (without the workspace helper):

```sh
gh repo create <org>/<product> --template N0SAFE-LABS/head-stack --private   # or --public
git clone git@github.com:<org>/<product>.git /Users/mathis/projects/workspace/products/<category>/<product>
cd /Users/mathis/projects/workspace/products/<category>/<product>
bun run init:product <name> --title "Product Title"
cd /Users/mathis/projects/workspace
bun run ws link on <name>   # optional: local org packages
bun run product <name> install
```

`bun run init:product <product-name> [--title "Product Title"] [--scope @scope] [--dry-run]` is documented in [`docs/guides/create-product.md`](docs/guides/create-product.md). It rewrites text files (README, AGENTS, root configs, apps, packages, tooling, infra, `.github`, `.env.example`) with the product name/scope and skips `docs/**`, `.opencode/**`, `scripts/init-product.ts`, `scripts/check-base.ts`, `bun.lock` and dependency folders. Upstream references (`N0SAFE-LABS/head-stack`, `N0SAFE-LABS/headstack`, `head-stack.git`) are protected and remain links back to the base.

After initialization, this README is branded for the product while the upstream links stay intact. From the workspace root, run product scripts through `bun run product <name> <script>`.

If the product already exists as a legacy repo, follow [`docs/guides/migrate-legacy-product.md`](docs/guides/migrate-legacy-product.md) instead.

## Quick start (base checkouts)

```sh
bun install
cp .env.example .env
bun run db:up        # PostgreSQL 17 on 5432
bun run db:migrate   # baseline auth schema
bun run dev          # API :3001 + web :3100 via Turbo
bun run dev:mobile   # Expo (separate terminal)
bun run check:base   # base invariants
bun run check        # base check + lint + test + type-check
```

Ports and URLs: API `http://localhost:3001` (`/api`, Better Auth `/api/auth`, health `GET /api/health`), web `http://localhost:3100` (proxies same-origin `/api/*` to `API_URL`), PostgreSQL `localhost:5432`.

## Repository layout

```text
apps/api/            NestJS API shell: oRPC host, auth module/session middleware, env Zod parsing, health, rate limit/security headers
apps/web/            Next.js App Router shell: providers, auth screen/session gate, /api/[...path] proxy, nextjs eslint preset
apps/mobile/         Expo Router shell: sign-in, tabs, SecureStore bearer auth, theme, app.config.ts
packages/api-contracts/  oRPC contracts + Zod schemas + common errors (health, auth, app)
packages/auth/       createHeadStackAuth factory + session helpers
packages/database/   Drizzle auth schema, pg client, SQL migration runner, baseline migration, drizzle config
packages/ui/         cn, Button, Badge Tailwind primitives
tooling/config-eslint/   local ESLint presets (library/react/nextjs/nestjs)
infra/docker/compose/docker-compose.dev.yml   PostgreSQL 17 dev stack
scripts/             check-base.ts, init-product.ts
.opencode/agents/    9 manager definitions (see manager playbook)
docs/                architecture, guides, changelog, lineage
.github/workflows/ci.yml   install, check:base, lint, type-check, test, format:check, build
```

Root scripts: `dev`, `dev:web`, `dev:api`, `dev:mobile`, `db:up`, `db:down`, `db:generate`, `db:migrate`, `build`, `type-check`, `lint`, `lint:fix`, `test`, `format`, `format:check`, `check:base`, `check`, `init:product`, `clean`. Root scripts filter out `@n0safe-labs/*` vendor/org packages.

## Documentation

- Architecture: [`docs/architecture/base-contract.md`](docs/architecture/base-contract.md) · [`docs/architecture/stack.md`](docs/architecture/stack.md)
- Versioning: [`docs/changelog.md`](docs/changelog.md) · Lineage: [`docs/lineage.md`](docs/lineage.md)
- Guides:
  - [`docs/guides/create-product.md`](docs/guides/create-product.md) — start a product from this template
  - [`docs/guides/development.md`](docs/guides/development.md) — local workflow, scripts, env, validation
  - [`docs/guides/manager-playbook.md`](docs/guides/manager-playbook.md) — agent hierarchy, 9 managers, dispatch and reporting
  - [`docs/guides/sync-base-updates.md`](docs/guides/sync-base-updates.md) — pull `base-vX.Y.Z` updates into a product
  - [`docs/guides/migrate-legacy-product.md`](docs/guides/migrate-legacy-product.md) — move an existing product onto Head Stack
  - [`docs/guides/plugins.md`](docs/guides/plugins.md) — product-owned plugin extension path
  - [`docs/guides/release-checklist.md`](docs/guides/release-checklist.md) — pre-release verification

## Base version and lineage

Base release: `base-v1.0.0` (see [`docs/changelog.md`](docs/changelog.md)). Head Stack was extracted from the Deployer → Pinpoint transformation, keeping only the reusable generic base: Deployer (monolith, tiers/BFF, Effect, deployment domain) → Pinpoint (task/location/plugin product) → Head Stack (generic base, no product domain). Full story in [`docs/lineage.md`](docs/lineage.md).

Managers and agents start with [`AGENTS.md`](AGENTS.md) and [`docs/guides/manager-playbook.md`](docs/guides/manager-playbook.md).
