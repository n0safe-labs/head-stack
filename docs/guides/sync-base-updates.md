# Sync Base Updates

How a product built from Head Stack pulls upstream base releases, resolves conflicts, and verifies the result.

Related: [Create a product](create-product.md) · [Development guide](development.md) · [Manager playbook](manager-playbook.md) · [Base contract](../architecture/base-contract.md) · [Stack architecture](../architecture/stack.md) · [Changelog](../changelog.md) · [Lineage](../lineage.md)

## 1. Upstream and base tags

Head Stack is `N0SAFE-LABS/head-stack`. Each product keeps an `upstream` remote and consumes base releases by git tag; `init:product` protects upstream references (`N0SAFE-LABS/head-stack`, `N0SAFE-LABS/headstack`, `head-stack.git`).

```bash
git remote add upstream https://github.com/N0SAFE-LABS/head-stack.git
# if it already exists:
# git remote set-url upstream https://github.com/N0SAFE-LABS/head-stack.git
git fetch --tags upstream
git remote -v
git tag --list 'base-v*' --sort=-v:refname | head
```

- Base release tags are `base-vX.Y.Z` (semver).
- Current base release: `base-v1.0.0` (2026-12-15).
- Release notes and breaking-change migration steps live in `docs/changelog.md`.

## 2. Inspect a release before touching product code

Read the target changelog first, then the diff. Example: upgrading from `base-v1.0.0` to the next tag.

```bash
OLD=base-v1.0.0
NEW=base-v1.1.0
git log --oneline "$OLD..$NEW"
git diff --stat "$OLD..$NEW"
git diff --name-status "$OLD..$NEW"
git show "$NEW:docs/changelog.md"
git show "$NEW:docs/architecture/base-contract.md"
git diff "$OLD..$NEW" -- scripts/init-product.ts scripts/check-base.ts bunfig.toml turbo.json package.json
```

What to look for:

- **Breaking changes** section and migration/upgrade steps in `docs/changelog.md`.
- Changes to base contracts (`@head-stack/auth`, `@head-stack/database`, `@head-stack/api-contracts`, `@head-stack/ui`), base contracts in `docs/architecture/base-contract.md`, app shells, env keys, root scripts, migration layout, `init-product.ts`, `check-base.ts`, or tooling.
- New files vs renamed files: map file changes to the product scope before resolving conflicts.
- Product-owned files touched by upstream changes: decide whether the product extension still belongs there or should move to a product package.

## 3. Ownership and scope mapping

| Area | Owner | Rule in a product repo |
| --- | --- | --- |
| Base packages/apps/config/tooling/scripts | Base via `base-manager` | Mirrored into the product as `@<scope>/*` by `init:product`. Treat structurally as base-owned; never fork base packages to add product features. |
| Product packages/apps/domain/schema/contracts/screens | Product | Use `@<scope>/*`; extend base contracts in product code. |
| `docs/**` | Base docs upstream; product docs product-owned | `init:product` leaves `docs/**` untouched. Do not edit base docs (`docs/architecture/base-contract.md`, `docs/architecture/stack.md`, `docs/changelog.md`, `docs/lineage.md`, base guides) for product-specific behavior. Add product-owned docs such as `docs/implementation-status.md`, `docs/roadmap.md`, `docs/decisions/`, `docs/architecture/product-*.md`. |
| `.opencode/**` | Base via `base-manager` | Upstream manager definitions; leave untouched by product syncs. |
| `scripts/init-product.ts`, `scripts/check-base.ts`, `bun.lock`, dependency dirs | Base / generated | Do not hand-edit; take lockfile changes and regenerate with `bun install`. |
| Upstream references | Protected | Keep `N0SAFE-LABS/head-stack`, `N0SAFE-LABS/headstack`, `head-stack.git` links intact. |

When applying a base diff to product files that were renamed by `init:product`, use the product mapping: `@head-stack/` → `@<scope>/`, `Head Stack` → product title, `head-stack` → product name, `headstack` → compact name (except protected upstream references). `bun run check:base` must pass with the product scope and no `@head-stack/` package references left in product code.

## 4. Sync workflow

Use a dedicated sync branch and PR. Keep product commits/PRs intact; never rewrite shared history or force-push shared branches. Only the primary integrator commits, pushes, merges, and tags.

Create the branch from the current product default branch.

```bash
git switch -c chore/sync-base-v1.1.0
```

### Merge workflow (recommended for shared/product branches)

```bash
git merge --no-ff base-v1.1.0
# resolve conflicts per section 5
bun install
bun run check:base
bun run check
bun run build
# primary integrator only:
git push origin chore/sync-base-v1.1.0
# open/update PR into the product branch; merge after CI + review
```

Use merge when the product branch is shared, multiple people/agents work on it, or product commits must remain on top without rewriting history. Keep the sync PR separate from feature PRs so conflicts are attributable.

### Rebase workflow (linear history, private branch)

Use when the product branch is private and not shared, and the old base tag is an ancestor of the product branch:

```bash
git rebase --onto base-v1.1.0 base-v1.0.0 <product-branch>
```

- Resolve conflicts commit by commit with the same rules as section 5.
- Verify with the commands above, then open/merge via PR.
- Never force-push `main` or any shared branch. If the template history was squashed so the old base tag is not an ancestor, use the merge workflow instead.

If sync fails or is not ready, leave it unmerged (`git merge --abort` or abandon the sync branch). Do not ship a half-resolved base.

## 5. Conflict strategy

Rules, in priority order:

1. **Base contract wins for base-owned behavior.** Signatures, env parsing, scripts, migration layout, auth/session behavior, security rules and tooling come from the new base contract. Adapt product call sites to the new contract; do not keep an old copy of a base package.
2. **Product extensions live in product-owned code.** If a product feature was added inside a base file/package, move it to a product package/app and let the base file match upstream. Never fork base packages silently.
3. **Never rewrite base behavior silently.** If a base file genuinely must change for the product, make the smallest override, record it in a product ADR under `docs/decisions/` (reason, scope, removal condition), and propose the generic fix upstream via `base-manager`. Temporary overrides must not outlive the upstream release that fixes them.
4. **Respect scope and protected references.** Keep product `@<scope>/*` naming; never reintroduce `@head-stack/*` package references into product code or rewrite protected upstream URLs. `docs/**` and `.opencode/**` remain upstream base docs/agents; product docs are separate files.
5. **Regenerate lockfiles.** Resolve manifest conflicts, then run `bun install`; never hand-merge `bun.lock`.

| Conflict | Resolution |
| --- | --- |
| Base contract signature/env/script changed | Take new base contract; update product call sites, env schema (`apps/api/src/config/env.ts`), `turbo.json` env lists, docs, tests. Follow changelog migration notes. |
| Product feature edited inside base package/app | Move feature to a product package/module or wrapper; restore base file to upstream behavior; keep product extension tested. |
| Root config/tooling collision | Accept base config/scripts; reapply only minimal additive product lines (workspace scope names, product env keys in `globalEnv`, `transpilePackages` entries). Do not fork scripts or weaken `check-base.ts`. |
| Branding/name collision | Keep product branding in product files; map upstream base names where the diff touches renamed files; preserve protected upstream URLs. |
| Base docs/agent conflict | Keep upstream base docs/managers. Put product-specific content in product-owned docs; send generic doc fixes upstream. |
| `bun.lock` conflict | Resolve `package.json` manifests first, then `bun install` to regenerate. Verify with `bun install --frozen-lockfile`. |
| Product needs new base-like capability | Implement in product first if product-specific; if generic, stop and request base change via `base-manager`, then sync a new `base-vX.Y.Z` tag. |

## 6. Breaking base changes

Base semver:

- **Major** `base-vX.0.0`: breaking change to an exported package contract/signature, env var, root script name, migration ledger/layout, auth/session behavior, or structural invariant.
- **Minor** `base-vX.Y.0`: backward-compatible generic additions.
- **Patch** `base-vX.Y.Z`: backward-compatible fixes/docs/tooling.

Every breaking release must include a dedicated **Breaking changes** section in `docs/changelog.md` with migration/upgrade steps; the sync guide is updated when the policy or workflow changes. Breaking changes are never silent.

Handling a breaking base release:

1. Read the changelog migration notes and base-contract diff before merging.
2. Have `base-manager` produce a product impact review: affected packages/apps, call sites, env keys, tests, docs and product release impact.
3. Apply codemods or manual steps from the changelog on the sync branch. Inspect diffs; never bulk-rewrite protected upstream references, product docs, or lockfiles.
4. Remove shims/copies of the old base contract. If the product temporarily needs old behavior, wrap it in product-owned code with an ADR and removal condition.
5. Re-run all gates (section 8) and record the base tag + migration notes in the product release notes. A major base sync may warrant a product minor/major release depending on user-visible impact.

## 7. Roles and base-manager review

- `sync-manager`: coordinates the product sync workstream under the manager playbook; plans conflict resolution and product integration; delegates disjoint workers; reports status/evidence.
- `base-manager`: owns base contract, stack docs, changelog, lineage, base release tags, and base-side review. For an upstream release, review the diff/changelog/version bump, confirm no product domain or branding leaks, check docs and base invariants, and prepare the release/tag plan for the primary integrator.
- Affected product managers (`backend-manager`, `web-manager`, `mobile-manager`, `plugin-manager`, `quality-docs-manager`, etc.) update only their product-owned call sites/docs within assigned files.
- Primary integrator: resolves overlaps, runs final repo-wide gates, commits, pushes, merges the sync PR, and creates/pushes base or product tags.

Handoff template for a sync:

```text
Role: sync-manager (base-manager review as needed)
From base tag: base-vX.Y.Z
To base tag: base-vX.Y.Z
Product scope: @<scope>
Scope: sync plan, conflict map, migration steps, product call-site updates
Own: <exact product files/packages/docs>
Exclude: base docs (.opencode/**, base-contract/stack/changelog/lineage unless upstream fix requested), protected upstream URLs, bun.lock manual edits
Validation: install, check:base, check, build (one command at a time; final gate primary only)
Report: Status / Changed / Validated / Blocked / Commit plan
```

Base-manager review checklist before a base tag is consumed:

- [ ] Diff contains generic base work only; no product domain/branding/remnants.
- [ ] `docs/changelog.md` has version/date section, grouped changes, and **Breaking changes** (or `None`) with migration steps when breaking.
- [ ] Base contract docs/guides updated for changed behavior; version bump matches semver.
- [ ] `init-product` scope mapping and protected upstream references still work when touched.
- [ ] Required docs/agents paths remain present; `check-base.ts` invariants are not weakened.
- [ ] Base tests pass; tag plan handed to primary integrator.

## 8. Verification after sync

Run commands one workspace validation at a time (host memory is limited); only primary integrator runs the final repo-wide gate. In a workspace-linked product, refresh local org packages first if needed (`bun run ws link on <name>` from `/Users/mathis/projects/workspace`).

| Command | Expected result |
| --- | --- |
| `bun install` | Exit 0; lockfile consistent with manifests; workspace links installed. Never commit `vendor/`. |
| `bun run check:base` | Exit 0; product scope derived from root package name, all workspace packages `@<rootName>/*`, required docs/agents present, no forbidden remnants, Bun-only lockfile, isolated linker, turbo env rules. |
| `bun run check` | Exit 0; runs `check:base` plus Turbo lint, test, type-check across product workspaces (`!@n0safe-labs/*`). |
| `bun run build` | Exit 0; API/web/app builds succeed (Next/Turbopack resolves workspace packages after linker/config changes). |
| `bun run test` | Exit 0; Vitest 5 colocated specs pass. (`check` already includes tests; use this for explicit test evidence or targeted runs via `bun run --cwd <workspace> test`.) |
| `bun run format:check` | Exit 0 when formatting is in scope for the change; resolve conflict formatting with `bun run format`. |

If base changes touch database/auth behavior, also run the live smoke path on a disposable local database (`bun run db:up`, `bun run db:migrate`, health + sign-up/sign-in) per [release checklist](release-checklist.md). Report any unrun check as `not verified — <reason>`.

## 9. Releasing Head Stack itself (`base-vX.Y.Z`)

Only the primary integrator creates/pushes tags; managers and workers never commit, tag, or push. `base-manager` prepares the release; the primary performs git operations after gates are green.

1. `base-manager`: confirm no product domain/remnants, changelog entry with heading `## base-vX.Y.Z — YYYY-MM-DD` and **Breaking changes** section, docs updated, tests covered, semver bump chosen, `init-product`/`check-base` checks green.
2. Primary integrator: run final base gates (`bun run check`, `bun run build`; `bun install --frozen-lockfile` in clean state) and confirm CI on the default branch is green.
3. Primary integrator commits the release-ready changes and creates an annotated tag:

```bash
git tag -a base-vX.Y.Z -m "Head Stack base X.Y.Z"
git push origin main
git push origin base-vX.Y.Z
```

4. Never move or delete an already-pushed base tag; if a defect is found, release a new patch/minor/major tag with a changelog entry.
5. Product teams sync the new tag per sections 1–8.

## 10. Contributing a fix upstream

When a product needs a change in generic base code:

1. Report it through `base-manager` with the product use case, affected base contract, and why a product-side extension is insufficient.
2. Work in the `head-stack` repo on a branch from `main` (not in the product repo). Remove all product-specific names/domain from the change.
3. Add or update tests and docs. Update `docs/changelog.md` per release conventions (heading/date, groups, **Breaking changes** section including migration steps if breaking). Do not weaken `check-base.ts` or add product-domain code to base.
4. Validate:

```bash
bun install
bun run check:base
bun run check
bun run build
```

5. Primary integrator pushes the branch and opens a PR against `N0SAFE-LABS/head-stack`; `base-manager` reviews contract/version/changelog impact. Managers/workers never commit or push.
6. After merge and base release (`base-vX.Y.Z`), sync the tag into products and remove any documented temporary override from `docs/decisions/`.
