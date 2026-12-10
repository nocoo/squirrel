import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import cloudflareConfig from "../cloudflare.config.ts";

const TEST_D1_ID = "00000000-0000-4000-8000-000000000002";

const resolved =
  typeof cloudflareConfig === "function"
    ? await cloudflareConfig({ mode: "test", isPreview: false })
    : cloudflareConfig;
const workerConfig = resolved.worker;
const workerEnv = (workerConfig?.env ?? {}) as Record<
  string,
  { type?: string; value?: string; id?: string }
>;

if (
  workerEnv.ENVIRONMENT?.value !== "test" ||
  (workerConfig?.domains && workerConfig.domains.length > 0) ||
  workerEnv.DB?.id !== TEST_D1_ID
) {
  throw new Error("Browser tests require isolated local bindings");
}

const state = mkdtempSync(join(tmpdir(), "squirrel-browser-"));
const marker = crypto.randomUUID();
const env = { ...process.env, CI: "1", SQUIRREL_TEST_STATE: state };

function applyMigrations() {
  const result = spawnSync(
    "bun",
    [
      "x",
      "cf",
      "d1",
      "migrations",
      "apply",
      TEST_D1_ID,
      "--local",
      "--mode",
      "test",
      "--persist-to",
      state,
      "--dir",
      "worker/migrations",
    ],
    { env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
  );
  if (result.status !== 0) throw new Error(result.stderr || result.stdout);
}

async function installAndVerifyMarker() {
  const mf = new Miniflare(
    convertV4MiniflareOptions({
      modules: true,
      script: "export default { fetch() { return new Response('ok'); } };",
      d1Databases: { DB: TEST_D1_ID },
      d1Persist: join(state, "v3/d1"),
    }),
  );
  try {
    const db = await mf.getD1Database("DB");
    await db.exec("CREATE TABLE _test_marker (id TEXT NOT NULL);");
    await db.prepare("INSERT INTO _test_marker (id) VALUES (?)").bind(marker).run();
    const row = await db.prepare("SELECT id FROM _test_marker").first<{ id: string }>();
    if (row?.id !== marker) {
      throw new Error("Test database marker mismatch");
    }
  } finally {
    await mf.dispose();
  }
}

async function runPrebuiltServer() {
  const prebuiltWorker = resolve(".cloudflare/output/v1/workers/default/bundle/index.js");
  const prebuiltAssets = resolve(".cloudflare/output/v1/workers/default/assets");
  const prebuiltClientIndex = join(prebuiltAssets, "index.html");
  if (!existsSync(prebuiltWorker) || !existsSync(prebuiltClientIndex)) {
    throw new Error(
      "SQUIRREL_PREBUILT_E2E=1 requires prebuilt B1 output in .cloudflare/output/v1/workers/default/ (run bun run build first)",
    );
  }

  const textBindings: Record<string, string> = {};
  for (const [key, binding] of Object.entries(workerEnv)) {
    if (binding.type === "text" && typeof binding.value === "string") {
      textBindings[key] = binding.value;
    }
  }

  const mf = new Miniflare(
    convertV4MiniflareOptions({
      host: "127.0.0.1",
      port: 27067,
      modules: true,
      scriptPath: prebuiltWorker,
      compatibilityDate: workerConfig?.compatibilityDate ?? "2026-10-01",
      compatibilityFlags: workerConfig?.compatibilityFlags ?? ["nodejs_compat"],
      d1Databases: { DB: TEST_D1_ID },
      d1Persist: join(state, "v3/d1"),
      kvNamespaces: { OAUTH_KV: workerEnv.OAUTH_KV?.id ?? "test-squirrel-oauth" },
      kvPersist: join(state, "v3/kv"),
      bindings: textBindings,
      assets: {
        directory: prebuiltAssets,
        bindingName: "ASSETS",
        routerConfig: { has_user_worker: true },
        assetConfig: {
          not_found_handling: "single-page-application",
          run_worker_first: true,
        },
      },
    }),
  );

  await mf.ready;
  await new Promise<void>((resolveStop) => {
    const stop = () => resolveStop();
    process.once("SIGTERM", stop);
    process.once("SIGINT", stop);
  });
  await mf.dispose();
}

try {
  applyMigrations();
  await installAndVerifyMarker();

  if (process.env.SQUIRREL_PREBUILT_E2E === "1") {
    await runPrebuiltServer();
  } else {
    const child = spawn(
      "bun",
      [
        "x",
        "cf",
        "dev",
        "--mode",
        "test",
        "--",
        "--host",
        "127.0.0.1",
        "--port",
        "27067",
        "--strictPort",
      ],
      { env, stdio: "inherit" },
    );
    const stop = () => child.kill("SIGTERM");
    process.on("SIGTERM", stop);
    process.on("SIGINT", stop);

    const code = await new Promise<number>((resolveExit, reject) => {
      child.on("error", reject);
      child.on("exit", (value) => resolveExit(value ?? 0));
    });
    process.exitCode = code;
  }
} finally {
  rmSync(state, { recursive: true, force: true });
}
