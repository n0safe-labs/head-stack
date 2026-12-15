# Stack architecture

Head Stack is one Bun/Turborepo workspace with three app shells, four base packages, local lint tooling, a Postgres dev stack and base tooling scripts.

## Architecture map

```text
Browser ──> apps/web (Next.js 16, :3100)
              │  /api/[...path] same-origin proxy (cookies forwarded, no-store)
              ▼
           apps/api (NestJS 12 + Express 5, :3001)
              ├─ /api/auth   Better Auth 1.7 (cookie + bearer plugin)
              ├─ /api/health health module
              └─ /api/*      oRPC procedures (@orpc/nest + OpenAPILink)
              │
              ▼
        services / repositories / @head-stack/api-contracts (Zod)
              │
              ▼
        Drizzle ORM 1.0-rc + pg Pool ──> PostgreSQL 17 (:5432)

Mobile ──> apps/mobile (Expo SDK 58, Expo Router)
              │ direct HTTPS/HTTP to EXPO_PUBLIC_API_URL
              │ Authorization: Bearer <token from SecureStore>
              ▼
           apps/api (same /api endpoints; no cookie proxy)
```

## Request flows

### Web browser (cookie auth, same-origin proxy)

```text
1. Browser calls http://localhost:3100/api/* (cookie included).
2. apps/web/src/app/api/[...path]/route.ts (force-dynamic) forwards method/body/headers
   to ${API_URL:-http://localhost:3001}/api/* with cache: 'no-store'.
3. API SessionMiddleware resolves cookie (or Authorization) once via Better Auth
   getSession → req.session / req.user → oRPC context AuthContext.
4. Route handler maps backend Authorization/session errors via oRPC/OAS contract and
   returns Response; cookies and set-cookie forwarded back to browser.
5. If API is unreachable, proxy returns 502 { "error": "API unavailable" }.
```

### Mobile (bearer auth, direct to API)

```text
1. sign-in POSTs ${EXPO_PUBLIC_API_URL}/api/auth/sign-in/email.
2. Bearer plugin returns token (set-auth-token header or body token); client stores it
   with expo-secure-store (localStorage only on web) and caches in memory.
3. Every API call attaches Authorization: Bearer <token> plus platform/app-version headers.
4. SessionMiddleware resolves the bearer token via Better Auth getSession.
5. CORS on API allows configured origins; native clients do not rely on cookies.
```

## Stack versions

| Area | Choice |
| --- | --- |
| Runtime/workspace | Bun 1.4.3, workspaces + catalogs + isolated linker; Turborepo 2.11 |
| Types | TypeScript 6.0.3 via `bun check --no-script` |
| Lint/format | ESLint 10 via `bun lint --no-script --type-aware`; local `@head-stack/config-eslint` presets (library/react/nextjs/nestjs on `@eslint/js` + `typescript-eslint`); Prettier via `bun fmt` + `@n0safe-labs/config-prettier` |
| Tests | Vitest 5.1.2, colocated `*.spec.ts`; API uses SWC metadata transform |
| API | NestJS 12, Express 5, oRPC 2.0.0-beta.46, Better Auth 1.7.30, Drizzle ORM 1.0.0-rc.5, drizzle-kit 0.31, pg, PostgreSQL 17, Zod 4 |
| Web | Next.js 16.5.1 App Router, React 19.3, Tailwind 4.3, TanStack Query 5, oRPC OpenAPILink |
| Mobile | Expo SDK 58, Expo Router ~58.1, React Native 0.88.2, SecureStore bearer auth; native modules (location/notifications/contacts/calendar/maps/tasks) are added by products |

## Ports, URLs and proxy

| Service | Address | Notes |
| --- | --- | --- |
| API | `http://localhost:3001` | base path `/api`; Better Auth `/api/auth`; health `GET /api/health` |
| Web | `http://localhost:3100` | `next dev -p ${WEB_PORT:-3100}` / `next start -p ${WEB_PORT:-3100}` |
| Web → API proxy | `/api/[...path]` | same-origin route handler, `force-dynamic`, forwards cookies/set-cookie/methods/bodies, `no-store`, 502 when API down; target `API_URL` default `http://localhost:3001` |
| PostgreSQL | `localhost:5432` | `postgres:17-alpine`, user/password/db `headstack`, volume/container `headstack-*` |
| Mobile | direct to API | `EXPO_PUBLIC_API_URL`, bearer token from SecureStore; Android emulator needs `http://10.0.2.2:3001` |

## Environment

Core env in `.env.example` and API Zod env schema:

| Variable | Example / default | Used by |
| --- | --- | --- |
| `PORT` | `3001` | API listen port |
| `API_URL` | `http://localhost:3001` | web proxy target |
| `WEB_ORIGIN` | `http://localhost:3100` | API CORS + Better Auth trusted origin |
| `DATABASE_URL` | `postgres://headstack:headstack@localhost:5432/headstack` | API/database/migrator |
| `BETTER_AUTH_SECRET` | replace with long random secret | Better Auth |
| `BETTER_AUTH_URL` | `http://localhost:3001` | Better Auth base URL |
| `TRUSTED_ORIGINS` | `http://localhost:3100` | extra trusted origins (comma-separated, deduped) |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3100` | web public URL |
| `NEXT_PUBLIC_API_URL` | `http://localhost:3001` | web public API URL |
| `EXPO_PUBLIC_API_URL` | `http://localhost:3001` | mobile API base |
| `NODE_ENV` | `development` / `test` / `production` | API env schema |

Plugin-related env keys (e.g. trusted signing keys) are product/plugin-manager owned and appear only when the product implements plugins; see `docs/guides/plugins.md`.

## Build and dev model

- **Package manager/linker:** Bun workspaces + catalogs + `bunfig.toml` `[install] linker = "isolated"`. Isolated linking symlinks packages into Bun's global store; Next/Turbopack is configured with the filesystem root so realpaths resolve.
- **Vendor mirror:** product repos may list `vendor/**` workspace globs to consume local `@n0safe-labs/*` org packages copied by `bun run ws link on <name>` from the workspace root. `vendor/` is a git-ignored real directory because Turborepo rejects workspaces outside the root and canonicalizes symlinks. Standalone clones have no `vendor/` and resolve org packages from the registry.
- **Turbo:** strict env mode passes `HOME`, `BUN_INSTALL`, `TMPDIR` (plus worker vars) via `globalPassThroughEnv`; without `HOME`/`TMPDIR` Vitest under Bun fails worker collection. Tasks do not depend on `^test`/`^lint`/`^type-check` because vendor/org workspaces are excluded.
- **Root scripts:** `dev` (Turbo api + web), `dev:web`, `dev:api`, `dev:mobile`, `db:up`, `db:down`, `db:generate`, `db:migrate`, `build`, `type-check`, `lint`, `lint:fix`, `test`, `format`, `format:check`, `check:base`, `check`, `init:product`, `clean`. Root scripts filter out `@n0safe-labs/*`.
- **Validation:** `bun run check` = `bun run check:base && turbo run lint test type-check --continue --filter='!@n0safe-labs/*'`.
- **CI:** `.github/workflows/ci.yml` installs from `bun.lock` (`--frozen-lockfile`) and runs check:base, lint, type-check, test, format:check, build. Husky pre-commit lints staged TS/JS files with type-aware lint.

## Design decisions

### Single API instead of Deployer tiers/BFF

Deployer ran 8 NestJS tiers (`bff`, `health`, `identity`, `project`, `runtime`, `fleet`, `node-agent`, `orchestrator`) plus `@deployer/shared` as a monolith of services; its shared core was welded to Deployer schema/auth/contracts and the branch had missing imports. Head Stack starts with **one NestJS API** using feature-first modules and controller → service → repository layering. One app is the right default for a new product; split into services only on measured operational need. No BFF: web and mobile share the same oRPC contracts via `OpenAPILink`.

### Effect omitted until needed

Deployer's Effect runtime (`Context.Service` tags, `static live`, `@deployer/nest-effect`) was coupled to Deployer authz/contracts. Pinpoint and Head Stack use plain NestJS DI + async services; Effect is not included until a concrete concurrency/resource need justifies adding it per module.

### Plugin architecture is an extension path, not base code

Plugins are a first-class architectural axis for products that need them, but the base ships **no plugin implementation**. The rules (data + permissions + declared contributions, no downloaded executable code in clients, trusted-key signature verification, declarative/remote/native runtime classes, fail-closed permission revocation, dependency ordering, isolated event dispatch, backend-only secrets/adapters) are specified for product teams in [`docs/guides/plugins.md`](../guides/plugins.md) and implemented by the product's `plugin-manager` in product packages/contracts/tables. A product never puts plugin code in base packages.

### Lineage

Deployer (monolith, 73 workspaces, 8 API tiers + BFF, 191 migrations, Effect, deployment domain) → Pinpoint (product repo with task/location/plugin domain) → Head Stack (generic base extracted from that transformation: single API, oRPC contracts, Better Auth + Drizzle, Next web shell, Expo mobile shell, local config-eslint, checks/guides/managers). Details: [`docs/lineage.md`](../lineage.md).

## Security boundary summary

- **HTTP/oRPC boundary:** Zod contract input/output validation, typed errors, body limits, security headers, CORS restricted to configured origins, in-memory sliding-window rate limiting on auth/sensitive endpoints (single-node limitation; swap to shared store when scaling).
- **Auth boundary:** Better Auth email/password + bearer plugin; session resolved once per request; cookie auth on web via same-origin proxy; bearer tokens stored in SecureStore on mobile; no client-supplied user IDs accepted as authority.
- **Database boundary:** `DATABASE_URL` only; pg Pool; SQL migrations tracked transactionally; secrets never committed.
- **Web proxy boundary:** only `/api/*` forwarded, blocks hop-by-hop headers, preserves set-cookie, no-store, 502 on API failure.
- **Mobile/native boundary:** documented Expo APIs only; `EXPO_PUBLIC_*` values are public; device capabilities need physical-device verification and must be reported honestly.
- **Plugin boundary (product-owned):** trusted keys from config not listing; published + signature-verified manifests only; permissions fail closed; no arbitrary code in web/mobile; backend remote adapters allowlisted, timeout/isolated; plugin failures never break core operations.
