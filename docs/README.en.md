<p align="center"><img src="../assets/brand/icon-rounded.png" alt="Squirrel" width="128" height="128" /></p>
<h1 align="center">Squirrel</h1>
<p align="center">Personal API key and token vault MCP server on Cloudflare Workers with OAuth 2.1 and Bot Bearer Tokens.</p>
<p align="center"><a href="https://squirrel.hexly.ai">Website</a> · <a href="../README.md">简体中文</a></p>

## What it does

Squirrel is a personal API key and token vault running on **Cloudflare Workers + D1 + KV**. It dispatches low-sensitivity credentials on demand to Gemini, Claude Code, Cursor, and automated agents over **Streamable HTTP MCP**, **OAuth 2.1 + PKCE**, and **headless Bot Bearer Tokens (`sq_live_...`)**.

- **Isolated management and protocol planes**: `/admin/*`, `/api/admin/*`, and `/authorize*` require Cloudflare Access (`Cf-Access-Jwt-Assertion` verified via JWKS), while `/.well-known/*`, `/oauth/*`, `/mcp`, and `/api/live` remain publicly reachable for MCP/OAuth clients.
- **Encrypted at rest**: Secret values are encrypted with Web Crypto AES-256-GCM (per-secret random 12-byte IV, `secret.id` as AAD, Worker Secret `MASTER_KEY`); Bot Tokens are stored only as SHA-256 hashes.

## Features

- **Folder and per-secret ACLs**: Organize secrets into folders; each OAuth client or Bot Token can be scoped to all secrets, specific folders (dynamically inheriting newly added secrets), or individual secrets, with plaintext read or metadata-only permission.
- **Dual authentication modes**:
  - **OAuth 2.1 + PKCE (RFC 9728 / 8414 / 7591 / 7009 / 8707 / 9207)**: Compatible with Gemini Custom Connected Apps (long `state` parameters over 3000 chars, KV-backed `/authorize` flow, `GET /mcp -> 405`).
  - **Headless Bot Bearer Tokens (`sq_live_...`)**: Built for non-interactive agents and CI scripts, with one-click rotation and revocation.
- **Auditing and 90-day retention**: Logs every MCP tool call and admin plaintext view (including the agent-declared `reason`), with a daily Cron job (`0 3 * * *`) purging audit records older than 90 days.
- **Basalt admin console**: Built with React 19, Vite 8, Tailwind CSS v4, and `@nocoo/basalt` using an amber primary palette.

## Usage

Production is hosted at [https://squirrel.hexly.ai](https://squirrel.hexly.ai):

- Sign in through Cloudflare Access to manage folders, secrets, OAuth approvals, Bot Tokens, and audit logs.
- Connect MCP clients to `https://squirrel.hexly.ai/mcp` (unauthenticated `POST /mcp` returns `401` + `WWW-Authenticate`; `GET /mcp` returns `405`), or authenticate headless scripts with a minted Bot Bearer Token.

## Development

Requires Bun 1.4+ and Node.js `>=22.23.4` (CI uses `26.12.1`). Run all commands from the repository root:

```sh
bun install --frozen-lockfile
bun run db:migrate      # Initialize local D1 schema (--local --env local)
bun run db:seed         # Optional: seed local sample data
bun run dev             # Start local server -> https://squirrel.dev.hexly.ai (127.0.0.1:7067)
bun run build           # Build Vite client and Worker bundle
bun run deploy:check    # Build and run cf deploy --prebuilt --dry-run
```

## Tests

```sh
bun run typecheck           # cf workers types + app/worker/tests typecheck
bun run lint                # Biome check-only (0 warnings)
bun run test:unit:coverage  # Client unit tests with coverage
bun run test:worker         # Worker / Miniflare D1 & KV tests with coverage
bun run test:api            # Isolated Miniflare HTTP integration tests (OAuth / Bot / MCP / Admin)
bun run test:e2e:bdd        # Playwright browser E2E suite (port 27067; requires Chromium)
```

## Stack

| Technology                                            | Role                                                                                        |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Cloudflare Workers / Hono                             | Streamable HTTP MCP server, OAuth 2.1 authorization server, and Cloudflare Access admin API |
| Cloudflare D1 / KV / Web Crypto                       | AES-256-GCM encrypted secret storage, OAuth state, and 90-day audit pruning                 |
| React 19 / Vite 8 / Tailwind CSS v4 / `@nocoo/basalt` | Amber-themed vault console and OAuth approval UI                                            |
| Vitest / Miniflare / Playwright / Biome               | Unit, Worker, API, browser tests, and static linting                                        |

## Documentation

- [docs/README.md](README.md) — Design documentation index
- [01. Overview & Architecture](01-overview-and-architecture.md)
- [02. Data Model, Crypto & ACLs](02-data-model-and-crypto.md)
- [03. OAuth 2.1, Bot Tokens & MCP Protocol](03-oauth-and-mcp-protocol.md)
- [04. Admin UI & API Specification](04-admin-ui-and-api.md)
- [05. Local Development, Testing & Operations](05-development-and-operations.md)
- [AGENTS.md](../AGENTS.md) — Engineering invariants, quality slots, and operational rules

## License

[MIT](../LICENSE)
