import { fileURLToPath } from "node:url";

const stubPath = fileURLToPath(new URL("./cloudflare-workers-stub.ts", import.meta.url));

Bun.plugin({
  name: "cloudflare-workers-stub",
  setup(build) {
    build.onResolve({ filter: /^cloudflare:workers$/ }, () => ({
      path: stubPath,
    }));
  },
});
