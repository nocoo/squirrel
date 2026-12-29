# Squirrel

Personal API key/token vault MCP server on Cloudflare Workers (Vite React SPA + Worker, D1, KV).
Docs: [README](README.md) · [Docs](docs/README.md) · [OAuth/MCP](docs/03-oauth-and-mcp-protocol.md) · [Ops](docs/05-development-and-operations.md) · [Retrospective](Retrospective.md)

## Commands & Pitfalls

- Dev: run `bun run db:migrate` (`cf d1 migrations apply 00000000-0000-4000-8000-000000000001 --local --mode local --dir worker/migrations`) before `bun run dev` (`cf dev --mode local -- --host 127.0.0.1`); local/test/prod config in `cloudflare.config.ts`.
- Types & Build: `bun run types` (`cf workers types` -> `.cloudflare/types/index.d.ts`), `bun run typecheck` (`bun check --no-script` on root, `worker/tsconfig.json`, and `tsconfig.tests.json`), `bun run check` (`fmt --check` + `lint --max-warnings=0` + `typecheck`), `bun run build` (`cf build` -> `.cloudflare/output/v1/workers/default/`).
- Hooks: `.githooks/pre-commit` (`core.hooksPath .githooks`) runs staged `bun fmt`/`bun lint`, staged `gitleaks`, and index-snapshot typecheck + `test:unit`; `.githooks/pre-push` keeps build, L1/L2/L3 tests, `typecheck:worker`, fmt/lint, and `osv-scanner`.
- Prebuilt tests: set `SQUIRREL_PREBUILT_WORKER=1` (`test:api`) and `SQUIRREL_PREBUILT_E2E=1` (`test:e2e:bdd`) after `bun run build` (reads `.cloudflare/output/v1/workers/default/`).
- Deploy: `bun run deploy:check` (`cf deploy --prebuilt --dry-run`) dry-runs; manual `bun run deploy`, prod D1 migrations (`cf d1 migrations apply 47120ece-5886-42a6-9382-72b3d907fcda --dir worker/migrations`), and secret rotation (`cf workers secrets update MASTER_KEY --worker squirrel-web`) need authorization.

## Invariants

- UI and `docs/` are Chinese; use `@nocoo/basalt` controls, amber primary, L0–L3 matte surfaces, and `ChartFrame` + Recharts.
- Management plane (`/admin*`, `/api/admin*`, `/authorize*`): CF Access JWT (`jose` JWKS), `Origin` check on mutations, `Cache-Control: no-store`.
- Protocol plane (`/.well-known/*`, `/oauth/*`, `/mcp`, `/api/live`): bypass CF Access; unauth `POST /mcp` -> `401` + `WWW-Authenticate`, `GET` -> `405`. For `/api/live` and monitoring setup, use `system1-live`.
- Encrypt secrets with AES-256-GCM (`MASTER_KEY`, `secret.id` AAD, 12-byte IV); store bot tokens (`sq_live_...`) only as SHA-256 hashes.
- Prod `cloudflare.config.ts`: keep `LOCAL_USER_EMAIL` empty, `workersDev`/`previewUrls` false, and retain prod `squirrel-db` (`47120ece-5886-42a6-9382-72b3d907fcda`) & `OAUTH_KV` (`574ee7f1a325425d82da165712ea7427`) IDs.
- Cron (`0 3 * * *`) runs `purgeExpiredAuditLogs(env.DB, 90)` and `provider.purgeExpiredData(env)`.
- `main` CI auto-deploys Worker (`D1`–`D5` in [pipeline.yml](.github/workflows/pipeline.yml), reusing `b1-build`; dispatch needs `deploy=true`).

## Quality Exceptions

Follows `system1-quality` ([quality-slots.yml](.github/workflows/quality-slots.yml)); all 12 slots enforced (`quality / Z1: Gate` on `main`).

- Coverage: `L1` (`bun test --coverage` + `lcov_gate.ts`) >=90% lines/functions on `src/{models,viewmodels,lib,hooks}` (no `src/data/api.ts`); `L2` (`bun test --coverage` + `lcov_gate.ts`) >=90% lines/functions on `worker/src` (excluding `worker/src/types.ts` and L3-covered `worker/src/index.ts`). `bunfig.toml` omits `coverageDir` so CLI `--coverage-dir` separates `coverage/` and `worker/coverage/`. Bun LCOV omits `BRF/BRH` branch records and ignores `/* v8 ignore */`.
- Lint gaps vs Biome: `bun lint` does not enforce `css/*`, `html/*`, `performance/noDelete`, or `security/noSecrets` (covered by G1 `gitleaks`); `public/**` is ignored in `[lint].ignorePatterns`.

## Resources & Isolation

| Lane  | Endpoint / State                                         | Boundary                               |
| ----- | -------------------------------------------------------- | -------------------------------------- |
| Dev   | `squirrel.dev.hexly.ai` (`:7067`), `.cloudflare/state`   | Local D1/KV (`developer@example.test`) |
| L3/L4 | Ephemeral (`L3`); `:27067` (`L4`, `SQUIRREL_TEST_STATE`) | Temp + `_test_marker`; no reuse        |
| Prod  | `squirrel.hexly.ai`, `squirrel-web`, `squirrel-db`       | Read-only unless authorized            |
