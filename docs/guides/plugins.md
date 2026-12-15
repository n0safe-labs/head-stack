# Plugins — Product-Owned Extension Blueprint

Generic architecture, security and test checklist for products that need an extension/plugin system.

**The base ships no plugin code.** Head Stack has no plugin packages, manifest schemas, permission catalog, registry, runtime, SDK, marketplace tables, UI or webhook adapter. Plugins are a product-owned extension path implemented by the product's `plugin-manager` in product packages/apps/tables. The product domain defines its own capability, permission, contribution and event catalogs. Pinpoint's task/location plugin stack is lineage only; do not copy its names or domain into the base or assume another product wants them.

Related: [Base contract](../architecture/base-contract.md) · [Stack architecture](../architecture/stack.md) · [Development guide](development.md) · [Manager playbook](manager-playbook.md) · [Release checklist](release-checklist.md) · [Lineage](../lineage.md)

## Decide first (YAGNI)

Only build this path when the product needs third-party extensions, marketplace installs, declarative views/actions, or remote integrations that must be installed per user. If not, skip it. Before any code, write product decision records (see [Decision record requirements](#decision-record-requirements)).

**Core rule:** plugins are **data + permissions + declared contributions**. Executable plugin code never runs inside web or mobile clients. Never add plugin implementation to base packages; generic base fixes go through `base-manager`.

## Runtime classes

Every manifest declares exactly one runtime class.

| Runtime | Execution | Install timing | Rules |
| --- | --- | --- | --- |
| `declarative` | Manifest + configuration values interpreted by functionality already shipped in the app. | Runtime-installable on all supported platforms (web/iOS/Android). | Only known declarative renderers/action types. No downloaded JavaScript, scripts, WebViews with remote code, or native code. |
| `remote` | Manifest names an allowlisted backend `adapterId`; execution happens on the product backend. | Runtime-installable definition; backend adapter must exist. | No adapter → `adapter_unavailable` at install/enable/upgrade. OAuth/API tokens stay server-side. Adapters are reviewed/deployed backend code, isolated with timeouts and error handling. |
| `native` | Manifest references a `capabilityId` bundled in a signed app release (Swift/Kotlin/native module). | Requires an app update / capability already present in the running app. | If the client has not reported the bundled capability, fail with `app_update_required`; marketplace shows "Requires app update". Never silently treat native as declarative. |

**iOS restriction:** iOS cannot runtime-install executable or native code. Native plugins work only when the referenced capability is bundled in a signed app release. Declarative manifests run on iOS via built-in interpreters; remote logic runs only on the backend.

Clients report platform, app version, API compatibility and bundled native capabilities during install/enable. Explicit reasons are returned for incompatibility.

## Manifest schema outline

Strict Zod validation at every boundary: closed enums, no unknown keys, no `any`, no `@ts-ignore`, no arbitrary code/JSON-schema escape hatches. Unknown IDs/versions/values fail validation.

- **Identity/version:** `manifestVersion: 1`; reverse-DNS `id` (e.g. `com.example.product.calendar`); semver `version`; `name`, `description`; `author { id, name, url? }`; `license`; `homepage` / `support` / `privacy` URLs.
- **Category:** closed enum — `integration | map-provider | feature | ui` (adapt choices to product; document additions).
- **Runtime:** discriminated union `{ type: 'declarative' } | { type: 'remote', adapterId } | { type: 'native', capabilityId }`.
- **Compatibility:** `{ apiVersion: semver range, minAppVersion: semver, platforms: ('ios' | 'android' | 'web')[] }`.
- **Capabilities:** `{ required: Capability[], optional: Capability[] }` — closed enum of host platform/native capabilities the plugin needs, e.g. `location.foreground`, `location.background`, `geofencing`, `contacts.read`, `calendar.read`, `calendar.write`, `notifications.local`, `native.share`, `network.outbound`. Data access belongs in permissions, not capabilities.
- **Permissions:** `{ id: Permission, reason: string, required: boolean }[]` — granular IDs from the product's closed permission catalog; unknown permission IDs fail manifest validation. Each permission declares risk (`low | medium | high | sensitive`), execution surface (`client | backend | native`) and platform restrictions where needed. No wildcard/all-data permission.
- **Dependencies:** `{ pluginId, versionRange, optional: boolean }[]` — checked at install (present, compatible version) and enable (enabled and compatible for required deps); no cycles.
- **Configuration:** versioned declarative form fields — `key`, `label`, `type: string | secret | boolean | number | select | url`, `required`, `description`, `default`, `options` for `select`, `placeholder`. No arbitrary JSON Schema, expressions, templates or code. `secret` values are write-only.
- **Contributions:** closed discriminated union of declarative UI/action definitions, adapted to the product domain (for example `entity-view`, `entity-action`, `panel`, `filter`, `map-layer`; Pinpoint used `task-view`/`task-action`). Every variant has an exact Zod shape and maps to a renderer/action already shipped in the app. Unknown kinds fail.
- **Events:** subscriptions from an approved closed event enum (product-domain events, e.g. `record.created` / `record.updated` / `record.deleted`; adapt names to the domain). Event-family permissions are checked at registration/subscription and dispatch.
- **Lifecycle:** `{ publishedAt?, deprecatedAt?, replacedBy?, changelog? }`.
- **Publication:** `{ status: draft | submitted | published | deprecated | suspended, channel: stable | beta }` — only `published` manifests install.
- **Signing envelope:** `SignedPluginEnvelope { manifest, signature: { algorithm: 'ed25519', keyId, signature, digest } }`. Sign canonical JSON; digest is SHA-256 of the canonical payload. Verify against configured trusted keys, never keys supplied in the listing/manifest.

All catalogs (capabilities, permissions, contributions, events, categories, configuration fields) are product-owned and closed. Document them in the product plugin architecture decision record before implementation.

## Signing, trust and central marketplace

- **Canonicalization + signature:** canonical JSON (sorted keys, stable serialization), Ed25519 sign/verify, `keyId` lookup, digest check. Tampered manifests, digest/signature mismatch, unknown/revoked key → fail closed.
- **Trusted keys:** configured on the server (product config/env or key registry), keyed by `keyId`, with rotation and revocation status. Never trust a key embedded in the listing or manifest being verified. Trusted-key config is product-owned; base only documents the rule.
- **Publication gate:** accept only signed, `published` manifests from trusted keys. Reject `draft`, `submitted`, `deprecated`, `suspended` for new installs; apply product policy for upgrades/deprecation/suspension; `stable`/`beta` channels are metadata and marketplace filters.
- **Central marketplace only:** the product's central marketplace/registry is the only distribution source. No arbitrary plugin URLs, third-party registries or client-side plugin discovery. Listings carry manifest + signed envelope + platform-controlled install/rating metadata; validate every listing server-side. Keep all published versions; exact installed version is pinned; upgrades are explicit.
- **Registry behavior:** publish/submit validation, search/filter by text/category/platform/capability, explicit version lookup, compatibility and trust status. Store definitions/versions in product database tables when persistence is needed; an in-memory registry is acceptable for tests/foundation.
- **Key rotation/revocation:** multiple trusted keys; revoked keys are refused; publishing/install/upgrade fail closed. Audit signed publication changes.

## Lifecycle and runtime

State per `(user, plugin)`: `installed` (disabled) → `enabled` → `disabled` / `error`; upgrade replaces pinned version; uninstall removes install state. Runtime is framework-free with a store port (e.g. `get/list/save/delete`), in-memory store for tests and a Drizzle store in the product database for production.

| Operation | Required behavior |
| --- | --- |
| `install(listing, { grantedPermissions, config? })` | Verify publication status `published`; verify Ed25519 signature/digest against configured trusted keys; validate manifest; check platform, `apiVersion`, `minAppVersion`; check native capability availability; check dependencies installed with compatible versions; verify all required permissions explicitly granted; validate config; check remote adapter allowlisted/available (`adapter_unavailable`); create record **disabled** (no active contributions/subscriptions). |
| `enable(pluginId)` | Re-check compatibility/platform/native bundle, dependencies enabled and version-satisfied, required permissions still granted, stored config valid, remote adapter available; bind remote handlers; activate contributions/subscriptions; state `enabled`. |
| `disable(pluginId)` | Refuse if another enabled plugin depends on it, or enforce explicit dependent-first ordering; unregister contributions/subscriptions and clear handlers; state `disabled` (install record remains). |
| `configure(pluginId, values)` | Validate against declarative config schema; merge/update; secret fields write-only — never returned by `list`/`get` or events; audit changes. |
| `upgrade(pluginId, listing, options?)` | Verify new listing/status/signature/manifest/adapter; check compatibility/dependencies/permissions/config; replace pinned version; remain `enabled` only if all required permissions remain granted and config/adapter/deps still valid, otherwise disable / require explicit re-enable. |
| `revokePermission(pluginId, permission)` | Remove grant; if plugin is enabled and permission is required, disable it first and unregister contributions/subscriptions (fail closed); audit. Optional permissions follow the product's explicit opt-in policy. |
| `uninstall(pluginId)` | Refuse while enabled dependents exist; remove install record, permission grants, configuration/non-secret data and secret refs, subscriptions/handlers; **never touch product domain data**; emit audit event. |
| `list` / `get` | Return redacted models: config secrets never returned; show status, pinned version, permissions, contributions summary, errors. |
| `contributions(kind?)` | Return active declared contributions only for enabled plugins (and authorized users); no hidden code execution. |
| `assertPermission(pluginId, permission)` | Succeed only when install is `enabled` and permission was explicitly granted; deny otherwise. |
| `registerEventHandler` / `dispatchEvent` | Bind only approved events; enforce enabled state, subscription and permission per event family; isolate every handler. |

Other rules:

- Dependencies: no cycles (reject at install/upgrade); missing/disabled/version-mismatched required dependency blocks enable; uninstall/disable rejects while enabled dependents exist (or caller disables dependents in order).
- Version pinning: exact installed version; upgrades explicit; `semver` range checks.
- Product domain authorization always applies on top of plugin permissions: effective access = core user authorization ∩ granted plugin permissions. Plugins act on behalf of the installing user only; permissions can narrow, never widen, user access.
- Never accept client-supplied user IDs as authority; audit install/enable/disable/configure/permission grant/revoke/upgrade/uninstall/event failures.

## Events and isolation

- Core domain events are published without letting plugins block or break core operations (e.g. asynchronous in-process bus or outbox; product chooses, document behavior). Only enabled, subscribed, permission-granted plugins on the installing owner's runtime receive an event. Deliver once per `(user, plugin, event)` even when a user has multiple platform runtimes; rebind persisted subscriptions after restart.
- `dispatchEvent` wraps each handler in sync + async `try/catch`, records per-plugin errors/audit (`event_failed`), and continues other handlers. A throwing/rejecting/slow handler never affects other plugins or the core operation; dispatch returns delivered/failed/skipped report.
- Declarative plugins have no executable handler; they only receive declarative contributions/config. Remote/native adapters bind handlers through the runtime.
- Event permissions are re-checked at dispatch time, not only at subscription; unsubscribed/disabled/unauthorized plugins are skipped.

## Remote adapters and webhook security

Remote adapters are product-owned backend code registered by `adapterId` (allowlist). The manifest only names the adapter ID.

- Missing/unregistered adapter → `adapter_unavailable` at install, enable, upgrade.
- On enable and after process restart, bind subscribed events to the adapter; read **fresh** persisted config and secrets per invocation (never cache cross-user/cross-plugin); invoke with validated scoped context, never a raw DB handle/session/actor/repository.
- Whole-handler timeout (`adapter_timeout`), caught failures (`adapter_failed`), schema validation of inputs/outputs, bounded logs, failure isolation; heavier adapters need bounded retries/circuit breakers/sandboxing later.
- OAuth client secrets, refresh tokens and API keys live only on the backend in sealed/encrypted credential storage referenced by rows; never sent to web/mobile, returned by plugin APIs, or logged.

If the product offers webhook/HTTP remote adapters:

- **Outbound URL validation:** HTTPS only; host allowlist; reject embedded credentials and blocked host suffixes; block private, loopback, link-local, multicast and unspecified IPv4/IPv6 literals and DNS-resolved addresses; resolve through a validating lookup and pin the validated IP for that request (DNS-rebinding/SSRF defense); use manual redirects and either disallow redirects or validate every hop with the same rules; cap body size and connect/total timeout; drain/destroy response bodies.
- **HMAC signing:** canonical event JSON/raw body signed with per-plugin write-only secret (e.g. `HMAC-SHA256`), signature header (`sha256=...`), timing-safe comparison, timestamp + delivery/event IDs for replay protection and receiver idempotency.
- **Inbound webhooks:** validate schema, signature, timestamp/replay and body size; raw body kept only in bounded memory for verification; isolate failures and record audit; no SSRF when processing callback URLs.
- **Secrets:** backend-only sealed storage; `secret` config fields write-only and never returned; external provider accounts scoped per user/provider; tokens decrypted only inside backend adapters.

## SDK: permission-gated host

- `definePlugin(manifestInput)` validates and returns a frozen/typed manifest for plugin authors.
- `createPluginHost({ runtime, pluginId, <domain port> })` exposes only explicit, scoped domain operations (e.g. `listRecords`, `getRecord`, `createRecord`, `updateRecord`, `deleteRecord` — product chooses minimal methods). Every host method calls `runtime.assertPermission(pluginId, permission)` before touching the injected port; denied calls must invoke the port zero times.
- Never expose repositories, database handles, sessions, Nest internals, raw filesystem/network/platform APIs, or unrestricted host objects. Plugins never get raw host capabilities; native bridges use only documented platform APIs already bundled in the app.
- Remote/native adapter authors implement ports declared by the SDK; plugin SDK excludes host internals. Product domain authorization still runs inside the port/service for the installing actor.

## Provenance and uninstall data preservation

Product domain data is independent of plugin installations. Uninstall removes install state only.

- Stable domain IDs never depend on a plugin ID; no foreign key from product domain rows to plugin installations.
- Persist provenance as data on domain records, e.g. `source` (or equivalent columns):

```ts
source: {
    type: 'core' | 'plugin' | 'import' | 'shared' | 'automation'
    pluginId?: string
    pluginVersion?: string
    externalProviderId?: string
    externalId?: string
}
```

Equivalent relational columns (e.g. `source_type`, `source_plugin_id`, `source_plugin_version`, `source_external_provider_id`, `source_external_id`) are fine; do not make `plugin_id` a FK to installs. Snapshot plugin ID/version at write time.

- Domain data remains readable/editable (per core authorization) after plugin uninstall or when the plugin is missing; basic flows must not be blocked. Provider-specific sync/actions are gated and show a missing-plugin state with provenance label.
- Pure helper/UX can report availability `core | installed | disabled | missing`; `pluginId` provenance is informational, never an authorization grant. Shared recipients need their own install/permission for plugin-specific sync, not for basic domain access.

## Storage and audit (suggested product tables)

All in product database migrations, not base:

| Table | Purpose / key fields |
| --- | --- |
| `plugin_definitions` | Plugin identity metadata (`id` reverse-DNS, name, author/publisher). |
| `plugin_versions` | Per-version `manifest` (JSONB), signature envelope, digest, `key_id`/trust status, publication status/channel, timestamps. |
| `plugin_installations` | Unique `(user_id, plugin_id)`, pinned version, status (`enabled`/`disabled`/`error`), installed/updated timestamps. |
| `plugin_permissions` | `installation_id`, permission ID, granted_at; unique per installation+permission. |
| `plugin_configurations` | Non-secret declarative config values; secret fields stored via sealed refs/encrypted payloads (never plaintext, never returned). |
| `plugin_audit_events` | Actor/user, plugin ID/version, action (install/enable/disable/configure/grant/revoke/upgrade/uninstall/event_failed), outcome, redacted detail, timestamp. |
| External credential refs (if remote integrations) | Per-user/provider encrypted/sealed token reference separate from plugin installs; tokens backend-only. |

Store secret references/encrypted payloads separately from readable config; redact secrets in list/get, logs and audit details. Record sensitive operations in the audit log.

## Security non-negotiables

- Plugins are data + permissions + declared contributions; **never** execute downloaded JavaScript/native code in web or mobile (`eval`, `new Function`, remote scripts, WebViews with remote code, downloaded binaries all forbidden).
- Strict Zod validation with closed enums at manifest, listing, config, event, adapter, webhook and API boundaries; no `any`, no `@ts-ignore`.
- Verify manifest signatures via Ed25519/canonical JSON against trusted keys from server config only — never a listing-supplied key; fail closed on unknown/revoked key, tampered manifest, digest mismatch.
- Only `published` manifests install; central marketplace is the only distribution source; exact version pinning; explicit upgrades.
- Explicit granular permissions only; no wildcard/all-data; required permissions checked at install and enable; revocation disables plugin if required; SDK/host checks at every privileged boundary; core authorization always intersects (narrow only).
- Remote adapters allowlisted backend code; missing adapter fails; timeout/isolation/fresh config; OAuth/API secrets server-side sealed, write-only and never returned/logged.
- Native plugins require a `capabilityId` bundled in a signed app release (`app_update_required` otherwise; iOS cannot runtime-install executable/native code); never silently treat native as declarative; marketplace labels "Requires app update".
- Dependency/version/cycle checks; disable/uninstall refuses enabled dependents; uninstall preserves product data/provenance and removes only install state; audit events emitted.
- Event handlers isolated (sync/async errors caught/recorded, other plugins/core unaffected); permission checked per event family.
- Webhook/remote HTTP: HTTPS + host allowlist, SSRF blocking incl. private/loopback/link-local/multicast/DNS validation, no automatic redirects or validated manual redirects, body size/timeouts, HMAC timing-safe verification + replay protection.
- Errors never leak stack traces/secrets; rate limit sensitive endpoints; audit sensitive plugin actions; never weaken base `check-base.ts` or add this code to base.

## Required tests

Each product implementing plugins must add colocated Vitest `*.spec.ts` tests covering at least:

- [ ] **Manifest validation:** accept valid manifests; reject invalid IDs/versions, unknown categories/runtimes/capabilities/permissions/events/contribution kinds/config field types, missing fields, wrong shapes, extra/unknown keys, arbitrary code/JSON-schema escapes.
- [ ] **Signature verification:** trusted key passes; untrusted/wrong/unknown key fails; edited/tampered manifest fails; digest mismatch fails; revoked key fails; verification uses configured trusted keys, never a key supplied by the listing.
- [ ] **Publication status gate:** draft/submitted/deprecated/suspended rejected at install/upgrade; only signed `published` manifests install; central registry rejects invalid/tampered/unsigned listings.
- [ ] **Permission enforcement and revocation:** install requires all required grants explicitly; optional stay off unless granted; `assertPermission` denies disabled/ungranted; SDK calls port zero times when denied; revoking required permission disables plugin and unregisters contributions/subscriptions; plugin cannot exceed core user authorization.
- [ ] **Dependencies/version/cycles:** missing dependency, wrong version range, disabled required dependency blocks enable; cycles rejected at install/upgrade; disable/uninstall refuses enabled dependents or requires ordered handling.
- [ ] **Lifecycle transitions:** install(disabled) → enable → disable → configure → upgrade → revoke → uninstall; enable re-checks all conditions; upgrade stays enabled only if permissions/config/deps valid; unknown plugin operations return `not_found`; adapter missing fails install/enable/upgrade with `adapter_unavailable`.
- [ ] **Configure secret redaction:** config validates types/required/enum; secret values accepted write-only, never returned from `list`/`get`, audit, or errors.
- [ ] **Event isolation:** dispatch skips disabled/unsubscribed/unauthorized/wrong-permission handlers; sync throws and async rejections are caught/recorded while other handlers still receive the event; core operation unaffected; dispatch report accurate; persisted subscriptions rebind after restart and deliver once per user/plugin/event.
- [ ] **Remote adapter allowlist, timeout, HMAC and SSRF URL validation:** only registered adapter IDs run; unregistered fails; handler timeout produces `adapter_timeout`; thrown errors produce `adapter_failed` isolated; fresh persisted config/secrets per invocation; webhook HMAC timing-safe verification (wrong/missing signature rejected, replay rejected); URL validation rejects HTTP, credentials, disallowed hosts, private/loopback/link-local/multicast/unspecified/resolved-blocked IPs, unsafe redirects, oversize bodies/slow responses; tests do not use real external network.
- [ ] **Uninstall keeps data:** domain records remain after uninstall; provenance (`pluginId`/version/external refs) remains; reads still work with missing-plugin state and provider-specific actions gated; uninstall removes only install/permissions/config/secret refs/subscriptions and writes audit event.
- [ ] **Native capability gate:** missing bundled capability fails install/enable with `app_update_required`; native plugin never treated as declarative; iOS cannot install executable/native runtime code; marketplace labels native "Requires app update"; capability bundle provenance/signed release assumption documented.

Also cover registry/key rotation/revocation, dependency-edge ordering, and audit output where implemented.

## Suggested product package layout

Adapt size to the product; avoid packages with no consumer. Do not create these in base.

```text
packages/plugin-contracts/     # manifest Zod schemas, SignedPluginEnvelope, catalogs/types, contribution/event unions
packages/plugin-permissions/   # closed permission catalog, risk/surface/platform metadata, grant evaluation
packages/plugin-registry/      # canonical JSON, Ed25519 sign/verify, trusted key registry, marketplace/listing validation
packages/plugin-runtime/       # lifecycle state machine, store port, event dispatch isolation, RemotePluginAdapter port
packages/plugin-sdk/           # definePlugin, createPluginHost permission-gated host
packages/database/             # product migrations + Drizzle repositories for plugin tables (existing product package)
apps/api/src/modules/plugins/  # Nest module controller -> service -> repository, env/trusted key config, audit
apps/web/...                   # declarative marketplace/plugin settings UI (known contributions only)
apps/mobile/...                # declarative marketplace/plugin settings UI (native capabilities gated by app release)
docs/architecture/product-plugin-architecture.md
docs/architecture/product-plugin-security.md
docs/decisions/NNNN-plugins.md
```

A small product can fold contracts+permissions or registry+runtime into fewer packages; splitting is at `plugin-manager`'s discretion. All package names use `@<scope>/*`; base packages remain untouched.

## plugin-manager and worker split

- `plugin-manager` owns design decision records, catalogs, security non-negotiables, task decomposition, integration review, docs and evidence. It launches only `explore`/`general` workers with disjoint files, never commits/pushes; primary integrator runs final repo gates and commits.
- Suggested disjoint workers:
  - **Contracts + permissions:** manifest/envelope/contribution/event schemas, closed permission catalog, validation tests.
  - **Registry/trust:** canonical JSON, Ed25519 sign/verify, trusted key rotation/revocation, marketplace validation + tests.
  - **Runtime:** lifecycle, dependency/version checks, permission revocation, store port/in-memory store, event dispatch isolation + tests.
  - **Remote adapters/webhooks:** allowlisted adapter port, timeout/isolation, SSRF URL validation, HMAC/replay tests (backend only).
  - **API module:** Nest plugin endpoints, auth/session wiring, audit events, env/trusted key schema, DB migrations, API tests.
  - **SDK host:** `definePlugin`, permission-gated host ports + tests.
  - **Web/mobile declarative UI:** marketplace/settings/contributions using known renderers, no code loading + tests.
- Managers assign exact owned/excluded paths and require one targeted validation command at a time.

## Commands (targeted tests)

Run from the product repo; use only workspaces that exist. One workspace command at a time.

```bash
bun run --cwd packages/plugin-contracts test
bun run --cwd packages/plugin-permissions test
bun run --cwd packages/plugin-registry test
bun run --cwd packages/plugin-runtime test
bun run --cwd packages/plugin-sdk test
bun run --cwd apps/api test
bun run --cwd apps/web test
bun run --cwd apps/mobile test
bun run check:base
bun run check
```

From the workspace root, `bun run product <name> <script>` runs the same scripts. Never use raw `tsc`/`eslint`; final repo-wide `bun run check`/`bun run build` belongs to the primary integrator. Live smoke for plugin install flows requires DB up/migrated (`bun run db:up`, `bun run db:migrate`) and is covered by the [release checklist](release-checklist.md).

## Decision record requirements

Before implementing plugins, create product-owned docs (e.g. `docs/architecture/product-plugin-architecture.md`, `docs/architecture/product-plugin-security.md`, or ADR `docs/decisions/NNNN-plugins.md`; never overwrite base docs). Record:

- [ ] Product need/user stories, non-goals, and why declarative/remote/native (or a subset) is required (YAGNI justification).
- [ ] Supported runtime classes and platform matrix; explicit iOS/native app-release policy ("Requires app update", signed app release capability bundle).
- [ ] Closed catalogs: categories, capabilities, permissions (risk/execution surface/platform restriction), configuration field types, contributions, events, and how unknown values fail validation.
- [ ] Manifest `manifestVersion` and `apiVersion` compatibility policy, `minAppVersion`/platform rules, semver upgrade/pinning behavior.
- [ ] Trust model: canonical JSON/Ed25519, trusted key source/config, key IDs/rotation/revocation, who may publish/sign, listing validation, central marketplace policy/channels/moderation/storage.
- [ ] Lifecycle state machine, dependency/dependent ordering, permission grant/revoke policy, config secret handling, audit events/storage schema.
- [ ] Remote adapters allowlist/ownership, timeout/limits/fresh config, webhook HMAC/replay/SSRF/body-size rules, secret/OAuth storage.
- [ ] Provenance data fields, uninstall data-preservation guarantee, missing-plugin read/UX behavior, core authz intersection.
- [ ] Package/app layout, migrations, manager/worker ownership, required tests mapped to this checklist, capability matrix status (including untested/native/design-only), and documentation update plan (`docs/implementation-status.md`, release notes).

The decision records and updated capability matrix are part of the Phase 6 exit evidence; limitations and untested runtime classes must be stated honestly.
