import { bindings, defineConfig, triggers } from "cf/config";

export default defineConfig((ctx) => {
  switch (ctx.mode) {
    case "local": {
      return {
        accountId: "d51a8fde361e4be31db17d8c56737c1f",
        worker: {
          name: "squirrel-local",
          compatibilityDate: "2026-10-01",
          compatibilityFlags: ["nodejs_compat"],
          entrypoint: "worker/src/index.ts",
          workersDev: false,
          previewUrls: false,
          observability: {
            enabled: true,
            headSamplingRate: 1,
          },
          assets: {
            notFoundHandling: "single-page-application",
            runWorkerFirst: true,
          },
          triggers: [
            triggers.scheduled({
              schedule: "0 3 * * *",
            }),
          ],
          env: {
            ENVIRONMENT: bindings.text("local"),
            PUBLIC_ORIGIN: bindings.text("https://squirrel.dev.hexly.ai"),
            CF_ACCESS_TEAM_DOMAIN: bindings.text("nocoo"),
            CF_ACCESS_AUD: bindings.text(
              "bd2de3c9093ed620bbddc709dbe628515d1c024dbbd1a73f0c2c072c1f4dbd56",
            ),
            LOCAL_USER_EMAIL: bindings.text("developer@example.test"),
            ALLOWED_REDIRECT_HOSTS: bindings.text(
              "oauth-redirect.googleusercontent.com,oauth-redirect-sandbox.googleusercontent.com,oauth-redirect-test.googleusercontent.com,vertexaisearch.cloud.google.com,gemini.google.com,localhost,127.0.0.1",
            ),
            DB: bindings.d1({
              name: "squirrel-local",
              id: "00000000-0000-4000-8000-000000000001",
            }),
            OAUTH_KV: bindings.kv({
              id: "local-squirrel-oauth",
            }),
            ASSETS: bindings.assets(),
          },
        },
      };
    }
    case "test": {
      return {
        accountId: "d51a8fde361e4be31db17d8c56737c1f",
        worker: {
          name: "squirrel-test",
          compatibilityDate: "2026-10-01",
          compatibilityFlags: ["nodejs_compat"],
          entrypoint: "worker/src/index.ts",
          workersDev: false,
          previewUrls: false,
          observability: {
            enabled: true,
            headSamplingRate: 1,
          },
          assets: {
            notFoundHandling: "single-page-application",
            runWorkerFirst: true,
          },
          triggers: [
            triggers.scheduled({
              schedule: "0 3 * * *",
            }),
          ],
          env: {
            ENVIRONMENT: bindings.text("test"),
            PUBLIC_ORIGIN: bindings.text("http://127.0.0.1:27067"),
            CF_ACCESS_TEAM_DOMAIN: bindings.text("nocoo"),
            CF_ACCESS_AUD: bindings.text(
              "bd2de3c9093ed620bbddc709dbe628515d1c024dbbd1a73f0c2c072c1f4dbd56",
            ),
            LOCAL_USER_EMAIL: bindings.text("test@example.test"),
            ALLOWED_REDIRECT_HOSTS: bindings.text(
              "oauth-redirect.googleusercontent.com,oauth-redirect-sandbox.googleusercontent.com,oauth-redirect-test.googleusercontent.com,vertexaisearch.cloud.google.com,gemini.google.com,localhost,127.0.0.1",
            ),
            DB: bindings.d1({
              name: "squirrel-test",
              id: "00000000-0000-4000-8000-000000000002",
            }),
            OAUTH_KV: bindings.kv({
              id: "test-squirrel-oauth",
            }),
            ASSETS: bindings.assets(),
          },
        },
      };
    }
    default: {
      return {
        accountId: "d51a8fde361e4be31db17d8c56737c1f",
        worker: {
          name: "squirrel-web",
          compatibilityDate: "2026-10-01",
          compatibilityFlags: ["nodejs_compat"],
          entrypoint: "worker/src/index.ts",
          workersDev: false,
          previewUrls: false,
          observability: {
            enabled: true,
            headSamplingRate: 1,
          },
          assets: {
            notFoundHandling: "single-page-application",
            runWorkerFirst: true,
          },
          domains: ["squirrel.hexly.ai"],
          triggers: [
            triggers.scheduled({
              schedule: "0 3 * * *",
            }),
          ],
          env: {
            ENVIRONMENT: bindings.text("production"),
            PUBLIC_ORIGIN: bindings.text("https://squirrel.hexly.ai"),
            CF_ACCESS_TEAM_DOMAIN: bindings.text("nocoo"),
            CF_ACCESS_AUD: bindings.text(
              "bd2de3c9093ed620bbddc709dbe628515d1c024dbbd1a73f0c2c072c1f4dbd56",
            ),
            LOCAL_USER_EMAIL: bindings.text(""),
            ALLOWED_REDIRECT_HOSTS: bindings.text(
              "oauth-redirect.googleusercontent.com,oauth-redirect-sandbox.googleusercontent.com,oauth-redirect-test.googleusercontent.com,vertexaisearch.cloud.google.com,gemini.google.com,localhost,127.0.0.1",
            ),
            DB: bindings.d1({
              name: "squirrel-db",
              id: "47120ece-5886-42a6-9382-72b3d907fcda",
            }),
            OAUTH_KV: bindings.kv({
              id: "574ee7f1a325425d82da165712ea7427",
            }),
            ASSETS: bindings.assets(),
          },
        },
      };
    }
  }
});
