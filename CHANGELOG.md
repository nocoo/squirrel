# Changelog

## v0.1.5 - 2026-12-19

### Changed
- Migrate toolchain to Bun 1.5.0 (`bun fmt`, `bun lint`, `bun check`, `bun test`), replacing Biome, TypeScript CLI, Vitest, Husky, and lint-staged.
- Replace `.husky/` hooks with zero-dependency `.githooks/` (`pre-commit` and `pre-push`) and add `bunfig.toml`.
- Bump pinned `nocoo/base-ci` workflows and actions to `v2026.28` (`75d55d94f2e5`).
- Update `AGENTS.md`, `docs/05-development-and-operations.md`, and test setup/preloads for the Bun 1.5 test runner.

## v0.1.4 - 2026-12-19

### Changed
- Bump pinned `nocoo/base-ci` workflows and actions to `v2026.27` (`a8a318475855`) and Node.js to `26.15.1` (addresses CVE-2026-143945).
