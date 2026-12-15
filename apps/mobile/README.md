# Head Stack Mobile

Expo SDK 58 / Expo Router shell for `@head-stack/mobile`. Base mobile client with auth, typed oRPC access and neutral Home/Settings screens.

## Structure

- `app/` — Expo Router routes: root layout with auth guard, `sign-in`, `(tabs)/index` (Home), `(tabs)/settings`, `+not-found`.
- `src/auth/auth-provider.tsx` — `AuthProvider` / `useAuth` context. Hydrates token and session, clears query caches on auth transitions, exposes sign-in/sign-up/sign-out/refresh.
- `src/lib/api.ts` — Typed oRPC client using `OpenAPILink` and `appContract` from `@head-stack/api-contracts`. Adds mobile headers and cached bearer token.
- `src/lib/auth.ts` — Better Auth bearer-token flow: email sign-in/sign-up, session fetch, sign-out, token persistence (`expo-secure-store` on native, guarded `localStorage` on web).
- `src/lib/headers.ts` — Pure mobile request/response header helpers (`x-head-stack-platform`, `x-head-stack-app-version`, bearer extraction).
- `src/lib/config.ts` — `API_URL` (normalized, trailing slash removed) and app version fallback.
- `src/lib/query.ts` — TanStack Query client, query keys, and `useHealthQuery()`.
- `src/components/` — Generic UI primitives (`Button`, `Chip`, `EmptyState`, `ErrorBanner`, `LoadingView`, `Screen`, `ScreenHeader`, `SectionCard`, `TextField`) and `errors.ts` helpers.
- `src/theme.ts` — Design tokens: colors, spacing, radius, fontSize and shadow.

## Setup

```sh
bun install
bun run dev        # expo start
bun run ios        # expo run:ios (development build)
bun run android    # expo run:android (development build)
bun run web        # expo start --web (web preview)
```

The app reads `EXPO_PUBLIC_API_URL` from the environment (or `.env`). It defaults to `http://localhost:3001`.

- iOS simulator and web: `http://localhost:3001` works when the API runs on the host.
- Android emulator: set `EXPO_PUBLIC_API_URL=http://10.0.2.2:3001`.
- Physical device: set `EXPO_PUBLIC_API_URL` to the host's LAN IP or an HTTPS URL reachable by the device.

Do not commit secrets or tokens.

## Auth token flow

1. `signInEmail` / `signUpEmail` POST JSON to `${API_URL}/api/auth/sign-in/email` or `/api/auth/sign-up/email`.
2. The bearer token is read from the `set-auth-token` response header, falling back to a string `token` field in the JSON body.
3. The token is cached in memory and persisted with `expo-secure-store` on iOS/Android or `localStorage` on web.
4. `fetchSession` GETs `/api/auth/get-session` with `Authorization: Bearer <token>` and validates the response with Zod. `401`/`403`/null sessions clear the token.
5. `signOut` best-effort POSTs `/api/auth/sign-out`, then always clears local storage/cache.
6. The oRPC client adds the bearer token and mobile headers to API calls; `AuthProvider` clears query caches between users.

`AuthProvider` expects a `QueryClientProvider` with the exported singleton `queryClient`. Protected routes wait for `useAuth().loading` before mounting query hooks so hydrated bearer tokens are attached to requests.

## Extending

- Add a screen as a file under `app/`; add authenticated tabs under `app/(tabs)/` and register them in `app/(tabs)/_layout.tsx`.
- Add API operations by extending the shared contract in `packages/api-contracts`, then add hooks in `src/lib/query.ts`.
- Native capabilities belong behind small adapters under `src/platform/` and must be declared in `app.config.ts` with platform permissions and Expo config entries when first needed.

## Validation

Run workspace commands from this directory, one at a time:

```sh
bun run type-check
bun run test
bun run lint
bun run format:check
```

`src/lib/headers.spec.ts` and `src/components/errors.spec.ts` run in the Node Vitest environment; native runtime behavior requires a device or simulator.
