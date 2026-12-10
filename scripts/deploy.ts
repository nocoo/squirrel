import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const { version } = JSON.parse(readFileSync("package.json", "utf8")) as { version: string };

if (process.env.CLOUDFLARE_ENV || process.env.SQUIRREL_TEST_STATE) {
  throw new Error("Deploy requires the production environment");
}

const workerConfigPath = ".cloudflare/output/v1/workers/default/worker.config.json";
if (!existsSync(workerConfigPath)) {
  const buildResult = spawnSync("bun", ["run", "build"], { stdio: "inherit" });
  if (buildResult.error) throw buildResult.error;
  if (buildResult.status !== 0) process.exit(buildResult.status ?? 1);
}

const config = JSON.parse(readFileSync(workerConfigPath, "utf8")) as {
  name?: string;
  workersDev?: boolean;
  previewUrls?: boolean;
  env?: Record<string, { type?: string; value?: string; id?: string }>;
};

if (
  config.name !== "squirrel-web" ||
  config.env?.ENVIRONMENT?.value !== "production" ||
  config.env?.PUBLIC_ORIGIN?.value !== "https://squirrel.hexly.ai" ||
  config.env?.LOCAL_USER_EMAIL?.value ||
  config.env?.CF_ACCESS_TEAM_DOMAIN?.value !== "nocoo" ||
  config.env?.CF_ACCESS_AUD?.value !==
    "bd2de3c9093ed620bbddc709dbe628515d1c024dbbd1a73f0c2c072c1f4dbd56" ||
  config.env?.DB?.id !== "47120ece-5886-42a6-9382-72b3d907fcda" ||
  config.env?.OAUTH_KV?.id !== "574ee7f1a325425d82da165712ea7427" ||
  config.workersDev !== false ||
  config.previewUrls !== false
) {
  throw new Error(
    "Production Worker, Access, D1, and KV configuration must match the approved deployment",
  );
}

const deployResult = spawnSync("bun", ["x", "cf", "deploy", "--prebuilt", "--tag", `v${version}`], {
  stdio: "inherit",
});
if (deployResult.error) throw deployResult.error;
if (deployResult.status !== 0) process.exit(deployResult.status ?? 1);
