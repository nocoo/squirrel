# Changelog

## v0.1.8 - 2027-01-02

### Changed
- Upgrade `@nocoo/basalt` to `^3.10.5` and align root metadata/CSS (`viewport-fit=cover`, light/dark `#f2f2f2`/`#131313` `theme-color`, L0 `html` background, `min-height: 100%`) and `DashboardLayout` (`layout="responsive"`, `hidden md:flex` desktop `Sidebar`, persistent `SidebarDrawer`, `AppHeader titleAs="span"` + `AppHeaderMenuButton className="md:hidden"`, direct-child `ContentIsland`) with Basalt 3.10.5 mobile Safari conventions.
- Complete 6-Zone & mobile Safari polish: replace `min-h-screen` with `min-h-dvh` in `AuthorizePage`, add explicit `min-w-0 grid-cols-1` to all 9 responsive grids, constrain Radix `ScrollArea` inner table width in `ScopeSelector`, make `PageHeader` action bars, card headers, and `AuditLogsPage` filter selects responsive at `320px`, and strip redundant `whitespace-nowrap` overrides on `DashboardPage` `Badge`s.
- Update toolchain and runtime dependencies (`vite` `8.4.6`, `@vitejs/plugin-react` `6.4.0`, `miniflare` `5.20261217.1`, `@cloudflare/vite-plugin` `2.2.3`, `cf` `1.4.0`, `ws` `8.23.4`).

## v0.1.7 - 2026-12-29

### Changed
- Align `/api/live` with `system1-live`: early-return `GET /api/live` in `worker/src/index.ts` before `getOAuthProvider()` while preserving `withSecurityHeaders`, probe D1 via `SELECT 1 AS ok` with a 2,000 ms deadline and explicit missing-binding `503` handling for `DB` and `OAUTH_KV` (`status: "down"` + `console.error`), add `Content-Type: application/json; charset=utf-8`, `Cache-Control: no-store`, `X-Robots-Tag: noindex`, and `checks: { db, kv }`, and update `scripts/verify-deployment.ts`, worker unit tests, and L3 protocol tests.
- Upgrade `@nocoo/basalt` to `^3.10.0` and align page layouts and controls.

## v0.1.6 - 2026-12-20

### Changed
- Upgrade `@nocoo/basalt` from `3.6.3` to `3.7.0` (along with its pinned `@radix-ui/*`, `cmdk`, and `tailwind-merge` transitive updates).
- Remove the `[data-slot="sheet-close"]` CSS hide workaround from `src/app/globals.css` while keeping `SidebarToggle mode="dismiss"`.
- Adopt `<SidebarProvider storageKey="squirrel:sidebar-collapsed">`, `<SidebarSearch registerShortcut shortcut="⌘K">`, and structured `SidebarItem` rows inside `SidebarGroup`, removing `PersistedSidebarProvider`, custom `⌘K` listener, and manual `railCollapsed` branch.

## v0.1.5 - 2026-12-19

### Changed
- Migrate toolchain to Bun 1.5.0 (`bun fmt`, `bun lint`, `bun check`, `bun test`), replacing Biome, TypeScript CLI, Vitest, Husky, and lint-staged.
- Replace `.husky/` hooks with zero-dependency `.githooks/` (`pre-commit` and `pre-push`) and add `bunfig.toml`.
- Bump pinned `nocoo/base-ci` workflows and actions to `v2026.28` (`75d55d94f2e5`).
- Update `AGENTS.md`, `docs/05-development-and-operations.md`, and test setup/preloads for the Bun 1.5 test runner.

## v0.1.4 - 2026-12-19

### Changed
- Bump pinned `nocoo/base-ci` workflows and actions to `v2026.27` (`a8a318475855`) and Node.js to `26.15.1` (addresses CVE-2026-143945).
