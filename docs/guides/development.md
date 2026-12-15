# Development Guide

Daily workflow for a product built on Head Stack. Paths and packages use `@<scope>/*` after `init:product`; `@head-stack/*` is the base name.

Related: [Create a product](create-product.md) · [Stack architecture](../architecture/stack.md) · [Base contract](../architecture/base-contract.md) · [Sync base updates](sync-base-updates.md)

## Install modes

| Mode | Setup | Resolution |
| --- | --- | --- |
| Linked workspace product | From `/Users/mathis/projects/workspace`: `bun run ws link on <name>` | Local `@n0safe-labs/*` org packages mirrored into `<product>/vendor/` (git-ignored). |
| Standalone clone | `bun install` | `@n0safe-labs/*` resolved from registry. |

After any local org package change, re-run `bun run ws link on <name>` from workspace root and `bun install` in the product. Never commit `vendor/`.

`bunfig.toml` uses `linker = "isolated"`: each workspace resolves only its declared dependencies (no phantom hoisting). Add dependencies to the workspace that imports them.

## Environment setup

```bash
cp .env.example .env
openssl rand -base64 32   # paste into BETTER_AUTH_SECRET (min 16 chars)
```

Keys:

```dotenv
PORT=3001
API_URL=http://localhost:3001
WEB_ORIGIN=http://localhost:3100
DATABASE_URL=postgres://<compact>:<compact>@localhost:5432/<compact>
BETTER_AUTH_SECRET=<random>
BETTER_AUTH_URL=http://localhost:3001
TRUSTED_ORIGINS=http://localhost:3100
NEXT_PUBLIC_APP_URL=http://localhost:3100
NEXT_PUBLIC_API_URL=http://localhost:3001
EXPO_PUBLIC_API_URL=http://localhost:3001
```

API validates env with Zod in `apps/api/src/config/env.ts`: `PORT`, `DATABASE_URL`, `BETTER_AUTH_SECRET` (min 16), `BETTER_AUTH_URL`, `WEB_ORIGIN`, `TRUSTED_ORIGINS` (comma list), `NODE_ENV`, `APP_VERSION`, plus product-owned keys (e.g. plugin trusted keys). Add new keys to the Zod schema and to `turbo.json` `globalEnv`.

Ports: API `3001` (`/api`, auth `/api/auth`, health `/api/health`), web `3100`, Postgres `5432`.

## Development commands

| Command | What it runs |
| --- | --- |
| `bun run dev` | Turbo dev for API + web (`--filter=@<scope>/api --filter=@<scope>/web`). |
| `bun run dev:local` | Same as `dev`. |
| `bun run dev:all` | Turbo dev for all product workspaces (`!@n0safe-labs/*`). |
| `bun run dev:api` | `apps/api` only. |
| `bun run dev:web` | `apps/web` only. |
| `bun run dev:mobile` | `bun run --cwd apps/mobile start` (Expo). |
| `bun run db:up` / `db:down` | Docker compose dev Postgres (`infra/docker/compose/docker-compose.dev.yml`). |
| `bun run db:migrate` | Custom SQL migrator (`apps` no; `packages/database`). |
| `bun run db:generate` | `drizzle-kit` draft generation (`packages/database`). |
| `bun run build` | Turbo build (`!@n0safe-labs/*`). |
| `bun run check:base` | `bun scripts/check-base.ts`. |
| `bun run check` | `check:base` + turbo lint/test/type-check `--continue`. |
| `bun run init:product` | `bun scripts/init-product.ts`. |
| `bun run clean` | Turbo clean + remove `.turbo` globs. |

Workspace runner (from `/Users/mathis/projects/workspace`): `bun run product <name> <script>` (e.g. `bun run product my-product type-check`).

## Database

Shared package: `@<scope>/database`. Exports: `createDatabase(url)` → `{ db, pool, close }`, `authSchema`, `HeadStackDatabase`, `applyMigrations`, `listMigrationFiles`, `splitStatements`.

Migrations are plain SQL directories, hand-written/checked:

```
packages/database/migrations/<timestamp>_<seq>_<slug>/migration.sql
# e.g. packages/database/migrations/20261215120000_001_things/migration.sql
```

- Statements split on `--> statement-breakpoint`.
- Applied migrations tracked in the migration ledger table; never edit an applied migration — add a new one.
- Keep the baseline migration in sync with the Drizzle schema.
- `bun run db:generate` (drizzle-kit) may draft diffs; apply committed dirs with `bun run db:migrate` (custom migrator).
- Baseline lives in `packages/database/migrations/`; schema in `packages/database/src/`.

### Adding Drizzle schema + migration

```ts
// packages/database/src/schema/things.ts
import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'

export const things = pgTable('things', {
    id: uuid('id').defaultRandom().primaryKey(),
    name: text('name').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})
```

Export it from the schema barrel, then write the SQL:

```sql
-- packages/database/migrations/20261215120000_001_things/migration.sql
CREATE TABLE "things" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    "name" text NOT NULL,
    "created_at" timestamptz NOT NULL DEFAULT now()
);

--> statement-breakpoint
CREATE INDEX "things_name_idx" ON "things" ("name");
```

```bash
bun run db:migrate
```

Repositories are Drizzle-only, live in `packages/database`:

```ts
// packages/database/src/repositories/things.repository.ts
import { things } from '../schema'
import type { HeadStackDatabase } from '../client'

export function createThingsRepository(db: HeadStackDatabase) {
    return {
        list: () => db.select().from(things),
        create: (values: typeof things.$inferInsert) =>
            db.insert(things).values(values).returning(),
    }
}
```

Check package `exports` for exact import paths when adding files.

## Adding an API feature

Feature-first Nest module under `apps/api/src/modules/<feature>/`:

```
apps/api/src/modules/things/
  things.module.ts
  things.controller.ts   # binds contracts, delegates
  things.service.ts      # rules; calls repository
```

Layers: controller → service → repository (Drizzle in `packages/database`). Contracts/schemas live in `packages/api-contracts`; Zod on every boundary. No `any`, no `@ts-ignore`.

### Contract

```ts
// packages/api-contracts/src/things.contract.ts
import { oc } from '@orpc/contract'
import { z } from 'zod'
import { COMMON_ERRORS } from './errors'

export const thingSchema = z.object({ id: z.string(), name: z.string() })

export const thingsContract = {
    list: oc
        .route({ method: 'GET', path: '/things' })
        .input(z.object({}))
        .output(z.array(thingSchema))
        .errors({ ...COMMON_ERRORS }),
}
```

Export `thingsContract` and schemas from `packages/api-contracts/src/index.ts`. Use oRPC `oc` + OpenAPI metadata, Zod input/output and shared errors.

### Controller + service

```ts
// apps/api/src/modules/things/things.controller.ts
import { Controller } from '@nestjs/common'
import { Implement } from '@orpc/nest'
import { thingsContract } from '@<scope>/api-contracts'
import { ThingsService } from './things.service'

@Controller()
export class ThingsController {
    constructor(private readonly things: ThingsService) {}

    @Implement(thingsContract.list)
    list() {
        return this.things.list()
    }
}
```

```ts
// apps/api/src/modules/things/things.service.ts
import { Inject, Injectable } from '@nestjs/common'
import { createThingsRepository } from '@<scope>/database'
import ...

@Injectable()
export class ThingsService {
    constructor(@Inject('DATABASE') private readonly db: HeadStackDatabase) {}

    async list() {
        return createThingsRepository(this.db).list()
    }
}
```

Rules:
- Controller binds contract via `@Implement(contract.proc)` and delegates; no business logic.
- Service owns rules, authorization checks and error mapping.
- Repository is Drizzle-only in `packages/database`.
- Register controller/provider in `things.module.ts` and import module in API root module.
- Auth: session middleware / `requireSession`; user authorization applies on top of plugin permissions.
- Error mapping via contracts (`COMMON_ERRORS`) and shared errors; don't leak raw DB errors.

## Adding a web route

Next.js 16.5 App Router, React 19.3, Tailwind 4.3, TanStack Query 5, oRPC client `apps/web/src/lib/orpc.ts` (`OpenAPILink`), proxy `apps/web/src/app/api/[...path]/route.ts` forwards `/api/*` to `API_URL` (default `http://localhost:3001`), forwards `cookie`/`set-cookie`, `force-dynamic`.

```tsx
// apps/web/src/app/(app)/things/page.tsx
'use client'

import { useQuery } from '@tanstack/react-query'
import { orpc } from '@/lib/orpc'

export default function ThingsPage() {
    const { data, isPending } = useQuery(orpc.things.list.queryOptions({ input: {} }))
    if (isPending) return <p>Loading…</p>
    return (
        <ul>
            {(data ?? []).map((thing) => (
                <li key={thing.id}>{thing.name}</li>
            ))}
        </ul>
    )
}
```

- Auth gate: use existing gate/screen; never bypass session checks in client routes.
- Providers (TanStack Query) wrap the app in root layout/providers.
- Use `@<scope>/ui` (`cn`, `Button`, `Badge`) and Tailwind utilities.
- ESLint uses `nextjs` preset.
- `transpilePackages` in Next config includes workspace packages.

## Adding mobile screen / native module

Expo SDK 58 (`expo ~58.1.3`), Expo Router `~58.1`, RN `0.88.2`, SecureStore bearer auth. Products add platform adapters under `apps/mobile/src/platform` and declare permissions in `app.config.ts`.

```tsx
// apps/mobile/app/things.tsx
import { useQuery } from '@tanstack/react-query'
import { api } from '@/src/lib/api'

export default function ThingsScreen() {
    const { data } = useQuery({ queryKey: ['things'], queryFn: () => api.things.list() })
    return (
        <FlatList
            data={data ?? []}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <Text>{item.name}</Text>}
        />
    )
}
```

- Routes use Expo Router files under `apps/mobile/app/`.
- Authenticated requests use SecureStore-stored bearer token; access native capabilities through `apps/mobile/src/platform` adapters, not direct calls in screens.
- Identifiers, scheme, plugins and permissions are declared in `apps/mobile/app.config.ts`. Add permission strings/plugins there whenever a native module needs them.
- Native modules (e.g. maps, notifications, contacts, calendar, task-manager, location) need an Expo dev build: `bun run --cwd apps/mobile run:ios` / `bun run --cwd apps/mobile run:android`. Expo Go only supports modules bundled in Go — expect limits.
- Shared types come from `packages/api-contracts`.

## Tests

- Vitest 5 (`^5.1.2`), colocated `*.spec.ts` next to subject. No separate test tree needed.
- API decorator/controller tests use SWC metadata transform (`unplugin-swc` + `@swc/core` configured in API Vitest config).
- Web component tests use Testing Library + jsdom.
- Configs come from `@n0safe-labs/config-vitest`.
- Run: `bun run test` or targeted `bun run --cwd apps/api test` (prefer workspace runner `bun run product <name> test` from workspace root).

```ts
// things.service.spec.ts (colocated)
import { describe, expect, it } from 'vitest'

describe('ThingsService', () => {
    it('lists things', async () => {
        // arrange fake repository / db, act, assert
        expect(true).toBe(true)
    })
})
```

Cover plugin lifecycle, permission enforcement, signature verification, task domain and provider builders when applicable.

## Validation

Memory-aware rule: run one workspace validation command at a time. Never invoke raw `tsc`, `eslint`, `npx tsc` or loops of per-package Turbo commands.

```bash
bun run check        # check:base + turbo lint test type-check (final gate, primary only)
bun run check:base   # base preservation
bun run type-check   # turbo type-check
bun run lint         # turbo lint
bun run lint:fix     # turbo lint:fix
bun run test         # turbo test
bun run build        # turbo build
bun run format       # turbo format
bun run format:check # turbo format:check
bun fmt .            # Prettier via root @n0safe-labs/config-prettier
```

Tooling specifics:
- TypeScript 6.0.3; per-package type-check uses `bun check --no-script` (Bun's TS checker), not raw `tsc`.
- Lint is Bun's built-in linter with ESLint 10 semantics: `bun lint --no-script --type-aware`. Presets: `library`, `react`, `nextjs`, `nestjs` from `@<scope>/config-eslint` (built on `@eslint/js` + `typescript-eslint`).
- Formatting: Prettier config at root via `@n0safe-labs/config-prettier`.
- Org packages `@n0safe-labs/*` are external workspaces and excluded from root turbo scripts (`--filter='!@n0safe-labs/*'`).

### Turbo strict env notes

`turbo.json`:
- `globalDependencies`: `bunfig.toml`, `.env`, `.env.local`.
- `globalPassThroughEnv`: `HOME`, `BUN_INSTALL`, `TMPDIR`, `NODE_OPTIONS`, `VITEST_WORKER_ID`, `VITEST_POOL_ID`, `VITEST_MAX_WORKERS`, `VITEST_E2E`.
- `globalEnv`: `NODE_ENV`, `API_URL`, `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `WEB_ORIGIN`, `EXPO_PUBLIC_API_URL`.
- Add any new env key read by a task/build to `globalEnv` (or task `env`); otherwise Turbo's strict env strips it. Add `TRUSTED_ORIGINS`, `APP_VERSION`, product keys (e.g. plugin trusted keys) when introduced.
- No `dependsOn` on `^test`, `^lint`, `^type-check`: each workspace validates independently; don't add cascading deps.

### Isolated linker / Turbopack

- `bunfig.toml` sets `linker = "isolated"` + global store: no hoisted phantom deps. Declare every dep in each workspace.
- Next.js uses Turbopack: keep workspace packages listed in `transpilePackages`; keep the app inside the repo root so Turbopack root/lockfile detection stays at repo root. Add workspace packages to `transpilePackages` when creating new ones.
- Workspaces glob includes `apps/**`, `packages/**`, `infra/**`, `tooling/**`, `vendor/**`.

## Troubleshooting

| Problem | Cause / fix |
| --- | --- |
| `@head-stack/config-eslint` cannot resolve after init/rename | Product package is now `@<scope>/config-eslint`. Run `bun install`; remove stale `node_modules`/`.turbo` if old links persist. Ensure every `eslint.config.*` imports the new scope. |
| Type-check command fails in scripts | Use `bun check --no-script` (TS 6) or root `bun run type-check`. No raw `tsc`/`npx tsc`. |
| Expo TS/typedRoutes errors | Routes types generated by Expo; run `bun run dev:mobile` / prebuild to regenerate `.expo/types`, keep route files under `apps/mobile/app/`. Don't hand-edit generated `.expo/` files. |
| Native module unavailable in Expo Go | Expo Go limits: use dev build `bun run --cwd apps/mobile run:ios` / `run:android`; declare permissions/plugins in `app.config.ts`. |
| `vendor/` stale after org package change | From workspace root: `bun run ws link on <name>`, then `bun install` in product. `vendor/` is git-ignored. |
| Port conflict | API `3001`, web `3100`, Postgres `5432`. Change `.env` + `WEB_ORIGIN`/`TRUSTED_ORIGINS` and compose port mapping consistently, or stop conflicting process. |
| DB migration not applied | Check dir name format, ledger table, `--> statement-breakpoint`, `DATABASE_URL`; run `bun run db:migrate`. Never edit applied migration. |
| Web API request fails | API not running on `:3001`, or `API_URL` wrong; proxy route forwards cookies/`set-cookie`. Check `TRUSTED_ORIGINS` includes `http://localhost:3100`. |
| Turbo task misses env var | Add key to `turbo.json` `globalEnv` (or task `env`) and restart dev. |
| Lint complains missing type info | `bun lint --no-script --type-aware` uses per-package tsconfig; ensure workspace is type-checked and deps installed. |
