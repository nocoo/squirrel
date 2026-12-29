import { describe, expect, it, vi } from "bun:test";
import pkg from "../../package.json";
import { handleLive } from "../src/live";
import type { WorkerBindings } from "../src/types";

function expectLiveHeaders(response: Response): void {
  expect(response.headers.get("Content-Type")).toBe("application/json; charset=utf-8");
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  expect(response.headers.get("X-Robots-Tag")).toBe("noindex");
}

describe("handleLive", () => {
  it("returns 200 ok with D1 + KV checks, required headers, and no success logging", async () => {
    const first = vi.fn().mockResolvedValue({ ok: 1 });
    const prepare = vi.fn(() => ({ first }));
    const env = {
      DB: { prepare },
      OAUTH_KV: {},
    } as unknown as Pick<WorkerBindings, "DB" | "OAUTH_KV">;
    const logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
    const infoSpy = vi.spyOn(console, "info").mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const response = await handleLive(env);
      expect(response.status).toBe(200);
      expectLiveHeaders(response);
      expect(prepare).toHaveBeenCalledWith("SELECT 1 AS ok");
      const text = await response.text();
      expect(text.length).toBeLessThanOrEqual(4096);
      expect(JSON.parse(text)).toEqual({
        status: "ok",
        service: "squirrel",
        version: pkg.version,
        storage: "d1",
        database: { connected: true },
        checks: { db: "ok", kv: "ok" },
      });
      expect(logSpy).not.toHaveBeenCalled();
      expect(infoSpy).not.toHaveBeenCalled();
      expect(errorSpy).not.toHaveBeenCalled();
    } finally {
      logSpy.mockRestore();
      infoSpy.mockRestore();
      errorSpy.mockRestore();
    }
  });

  it("returns 503 down when DB or OAUTH_KV binding is missing", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const noDb = await handleLive({ OAUTH_KV: {} } as unknown as Pick<
        WorkerBindings,
        "DB" | "OAUTH_KV"
      >);
      expect(noDb.status).toBe(503);
      expectLiveHeaders(noDb);
      expect(await noDb.json()).toEqual({
        status: "down",
        service: "squirrel",
        version: pkg.version,
        storage: "d1",
        database: { connected: false },
        checks: { db: "error", kv: "ok" },
      });

      const noKv = await handleLive({
        DB: { prepare: vi.fn(() => ({ first: vi.fn().mockResolvedValue({ ok: 1 }) })) },
      } as unknown as Pick<WorkerBindings, "DB" | "OAUTH_KV">);
      expect(noKv.status).toBe(503);
      expectLiveHeaders(noKv);
      expect(await noKv.json()).toEqual({
        status: "down",
        service: "squirrel",
        version: pkg.version,
        storage: "d1",
        database: { connected: true },
        checks: { db: "ok", kv: "error" },
      });
      expect(errorSpy).toHaveBeenCalledWith("live_check_missing_binding", "DB");
      expect(errorSpy).toHaveBeenCalledWith("live_check_missing_binding", "OAUTH_KV");
    } finally {
      errorSpy.mockRestore();
    }
  });

  it("returns sanitized 503 down on DB error, unexpected row, or deadline timeout", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const failed = await handleLive({
        DB: {
          prepare: vi.fn(() => ({
            first: vi.fn().mockRejectedValue(new Error("secret internal d1 error")),
          })),
        },
        OAUTH_KV: {},
      } as unknown as Pick<WorkerBindings, "DB" | "OAUTH_KV">);
      expect(failed.status).toBe(503);
      expectLiveHeaders(failed);
      const text = await failed.text();
      expect(text).not.toContain("secret internal d1 error");
      expect(JSON.parse(text)).toEqual({
        status: "down",
        service: "squirrel",
        version: pkg.version,
        storage: "d1",
        database: { connected: false },
        checks: { db: "error", kv: "ok" },
      });

      const badRow = await handleLive({
        DB: { prepare: vi.fn(() => ({ first: vi.fn().mockResolvedValue({ ok: 0 }) })) },
        OAUTH_KV: {},
      } as unknown as Pick<WorkerBindings, "DB" | "OAUTH_KV">);
      expect(badRow.status).toBe(503);

      const never = new Promise<never>(() => {});
      const timedOut = await handleLive(
        {
          DB: { prepare: vi.fn(() => ({ first: vi.fn(() => never) })) },
          OAUTH_KV: {},
        } as unknown as Pick<WorkerBindings, "DB" | "OAUTH_KV">,
        15,
      );
      expect(timedOut.status).toBe(503);
      expectLiveHeaders(timedOut);
      expect(await timedOut.json()).toEqual({
        status: "down",
        service: "squirrel",
        version: pkg.version,
        storage: "d1",
        database: { connected: false },
        checks: { db: "error", kv: "ok" },
      });

      const expired = await handleLive(
        {
          DB: { prepare: vi.fn(() => ({ first: vi.fn(() => never) })) },
          OAUTH_KV: {},
        } as unknown as Pick<WorkerBindings, "DB" | "OAUTH_KV">,
        0,
      );
      expect(expired.status).toBe(503);
      expect(errorSpy).toHaveBeenCalledWith("live_check_db_failed", "live_timeout");
    } finally {
      errorSpy.mockRestore();
    }
  });
});
