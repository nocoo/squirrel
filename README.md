<p align="center"><img src="assets/brand/icon-rounded.png" alt="Squirrel" width="128" height="128" /></p>
<h1 align="center">Squirrel</h1>
<p align="center">部署在 Cloudflare Workers 上的个人级 API Key / Token 托管 MCP 服务，支持 OAuth 2.1 与无头 Bot Bearer Token。</p>
<p align="center"><a href="https://squirrel.hexly.ai">站点</a> · <a href="docs/README.en.md">English</a></p>

## 这是什么

Squirrel（松鼠）是部署在 **Cloudflare Workers + D1 + KV** 上的个人级 API Key / Token 托管服务，通过标准 **Streamable HTTP MCP**、**OAuth 2.1 + PKCE** 与 **无头 Bot Bearer Token（`sq_live_...`）** 向 Gemini、Claude Code、Cursor 及自动化 Agent 按需分发低敏凭证。

- **管理面与协议面隔离**：`/admin/*`、`/api/admin/*`、`/authorize*` 受 Cloudflare Access（`Cf-Access-Jwt-Assertion` + JWKS）保护；`/.well-known/*`、`/oauth/*`、`/mcp` 与 `/api/live` 对公网放行。
- **零明文静态落盘**：密钥明文使用 Web Crypto AES-256-GCM 加密（每条独立 12 字节随机 IV + `secret.id` AAD，主密钥由 Worker Secret `MASTER_KEY` 注入）；Bot Token 仅存 SHA-256 哈希。

## 功能

- **文件夹与单密钥细粒度授权**：支持创建文件夹归类凭证；每个 OAuth 客户端或 Bot Token 可独立配置「全部 / 指定文件夹（动态继承新增密钥）/ 指定单个密钥」与「允许读取明文 / 仅元数据」。
- **双模接入**：
  - **OAuth 2.1 + PKCE（RFC 9728 / 8414 / 7591 / 7009 / 8707 / 9207）**：兼容 Gemini Custom Connected Apps（含 3000+ 字符超长 `state`、`/authorize` KV 事务化、`GET /mcp -> 405`）。
  - **无头 Bot Bearer Token（`sq_live_...`）**：适用于无浏览器交互的 Agent 与 CI 脚本，支持一键轮换与吊销。
- **可观测性与 90 天自动清理**：完整审计每次工具调用与后台明文查看（含 AI 声明 `reason`），每日 Cron（`0 3 * * *`）自动清理超过 90 天的历史日志。
- **Basalt 管理后台**：基于 React 19、Vite 8、Tailwind CSS v4 与 `@nocoo/basalt` 构建，采用琥珀色主题。

## 使用

生产站点部署在 [https://squirrel.hexly.ai](https://squirrel.hexly.ai)：

- 管理后台与 OAuth 作用域审批通过 Cloudflare Access 登录后在浏览器中操作。
- MCP 客户端接入 `https://squirrel.hexly.ai/mcp`（未认证 `POST /mcp` 返回 `401` + `WWW-Authenticate`，`GET /mcp` 返回 `405`）；自动化脚本可使用在后台签发的无头 Bot Bearer Token。

## 开发

运行环境要求 Bun 1.4+ 与 Node.js `>=22.23.4`（CI 使用 `26.12.1`），所有命令在仓库根目录执行：

```sh
bun install --frozen-lockfile
bun run db:migrate      # 初始化本地 D1 表结构（--local --env local）
bun run db:seed         # 可选：写入本地示例数据
bun run dev             # 启动本地服务 -> https://squirrel.dev.hexly.ai (127.0.0.1:7067)
bun run build           # 构建 Vite 客户端与 Worker 产物
bun run deploy:check    # 构建并执行 cf deploy --prebuilt --dry-run
```

## 测试

```sh
bun run typecheck           # cf workers types + app/worker/tests 类型检查
bun run lint                # Biome 严格检查（0 warnings）
bun run test:unit:coverage  # 前端单元测试与覆盖率
bun run test:worker         # Worker / Miniflare D1 & KV 测试与覆盖率
bun run test:api            # 隔离 Miniflare HTTP 集成测试（OAuth / Bot / MCP / Admin）
bun run test:e2e:bdd        # Playwright 浏览器端到端测试（端口 27067，需先安装 Chromium）
```

## 技术栈

| 技术                                                  | 用途                                                                        |
| ----------------------------------------------------- | --------------------------------------------------------------------------- |
| Cloudflare Workers / Hono                             | Streamable HTTP MCP 服务端、OAuth 2.1 授权服务与 Cloudflare Access 管理接口 |
| Cloudflare D1 / KV / Web Crypto                       | AES-256-GCM 密钥存储、OAuth 状态与 90 天审计日志清理                        |
| React 19 / Vite 8 / Tailwind CSS v4 / `@nocoo/basalt` | 琥珀色主题管理控制台与 OAuth 授权页面                                       |
| Vitest / Miniflare / Playwright / Biome               | 单元、Worker、API、浏览器测试与静态检查                                     |

## 文档

- [docs/README.md](docs/README.md) — 设计文档总索引
- [01. 概览与系统架构](docs/01-overview-and-architecture.md)
- [02. 数据模型、加密与授权策略](docs/02-data-model-and-crypto.md)
- [03. OAuth 2.1、Bot Token 与 MCP 协议规范](docs/03-oauth-and-mcp-protocol.md)
- [04. 管理后台与 API 规范](docs/04-admin-ui-and-api.md)
- [05. 本地开发、测试与部署运维](docs/05-development-and-operations.md)
- [AGENTS.md](AGENTS.md) — 工程约束、质量槽位与运行规范

## 许可证

[MIT](LICENSE)
