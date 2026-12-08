# Squirrel

Personal API key/token vault MCP server on Cloudflare Workers (Vite React SPA + Worker, D1, KV).
Docs: [README](README.md) · [Docs](docs/README.md) · [OAuth/MCP](docs/03-oauth-and-mcp-protocol.md) · [Ops](docs/05-development-and-operations.md) · [Retrospective](Retrospective.md)

## Commands & Pitfalls

- Dev: run `bun run db:migrate` (`--local --env local`) before `bun run dev`; local config in `wrangler.jsonc`.
- Prebuilt tests: set `SQUIRREL_PREBUILT_WORKER=1` (`test:api`) and `SQUIRREL_PREBUILT_E2E=1` (`test:e2e:bdd`) after `bun run build`.
- Deploy: `bun run deploy:check` dry-runs; manual `bun run deploy`, prod D1 migrations, and secret rotation need authorization.

## Invariants

- UI and `docs/` are Chinese; use `@nocoo/basalt` controls, amber primary, L0–L3 matte surfaces, and `ChartFrame` + Recharts.
- Management plane (`/admin*`, `/api/admin*`, `/authorize*`): CF Access JWT (`jose` JWKS), `Origin` check on mutations, `Cache-Control: no-store`.
- Protocol plane (`/.well-known/*`, `/oauth/*`, `/mcp`, `/api/live`): bypass CF Access; unauth `POST /mcp` -> `401` + `WWW-Authenticate`, `GET` -> `405`.
- Encrypt secrets with AES-256-GCM (`MASTER_KEY`, `secret.id` AAD, 12-byte IV); store bot tokens (`sq_live_...`) only as SHA-256 hashes.
- Prod `wrangler.jsonc`: keep `LOCAL_USER_EMAIL` empty, `workers_dev`/`preview_urls` false, and retain prod `squirrel-db` & `OAUTH_KV` IDs.
- Cron (`0 3 * * *`) runs `purgeExpiredAuditLogs(env.DB, 90)` and `provider.purgeExpiredData(env)`.
- `main` CI auto-deploys Worker (`D1`–`D5` in [pipeline.yml](.github/workflows/pipeline.yml), reusing `b1-build`; dispatch needs `deploy=true`).

## Quality Exceptions

Follows `system1-quality` ([quality-slots.yml](.github/workflows/quality-slots.yml)); all 12 slots enforced (`quality / Z1: Gate` on `main`).

- Coverage: `L1` >=80% on `src/{models,viewmodels,lib,hooks}`; `L2` >=80% on `worker/src`.

## Resources & Isolation

| Lane  | Endpoint / State                                         | Boundary                               |
| ----- | -------------------------------------------------------- | -------------------------------------- |
| Dev   | `squirrel.dev.hexly.ai` (`:7067`), `.wrangler/state`     | Local D1/KV (`developer@example.test`) |
| L3/L4 | Ephemeral (`L3`); `:27067` (`L4`, `SQUIRREL_TEST_STATE`) | Temp + `_test_marker`; no reuse        |
| Prod  | `squirrel.hexly.ai`, `squirrel-web`, `squirrel-db`       | Read-only unless authorized            |
