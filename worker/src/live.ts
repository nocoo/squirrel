import pkg from "../../package.json";
import type { WorkerBindings } from "./types";

const LIVE_TIMEOUT_MS = 2_000;
const LIVE_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex",
};

// Limits handler wait time against a shared deadline; does not cancel in-flight D1 queries.
async function withDeadline<T>(promise: Promise<T>, deadline: number): Promise<T> {
  const remaining = deadline - Date.now();
  if (remaining <= 0) {
    throw new Error("live_timeout");
  }
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("live_timeout")), remaining);
      }),
    ]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

export async function handleLive(
  env: Pick<WorkerBindings, "DB" | "OAUTH_KV">,
  timeoutMs = LIVE_TIMEOUT_MS,
): Promise<Response> {
  const deadline = Date.now() + timeoutMs;
  let dbOk = false;

  if (!env?.DB) {
    console.error("live_check_missing_binding", "DB");
  } else {
    try {
      const row = await withDeadline(
        env.DB.prepare("SELECT 1 AS ok").first<{ ok: number }>(),
        deadline,
      );
      if (row?.ok !== 1) {
        throw new Error("unexpected_result");
      }
      dbOk = true;
    } catch (err) {
      console.error("live_check_db_failed", err instanceof Error ? err.message : String(err));
    }
  }

  const kvOk = Boolean(env?.OAUTH_KV);
  if (!kvOk) {
    console.error("live_check_missing_binding", "OAUTH_KV");
  }

  const healthy = dbOk && kvOk;
  return new Response(
    JSON.stringify({
      status: healthy ? "ok" : "down",
      service: "squirrel",
      version: pkg.version,
      storage: "d1",
      database: { connected: dbOk },
      checks: {
        db: dbOk ? "ok" : "error",
        kv: kvOk ? "ok" : "error",
      },
    }),
    {
      status: healthy ? 200 : 503,
      headers: LIVE_HEADERS,
    },
  );
}
