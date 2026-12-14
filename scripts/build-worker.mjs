// Runs `next build` for the Cloudflare Worker (called by `opennextjs-cloudflare build`
// through open-next.config.ts). Cross-platform replacement for `DEPLOY_TARGET=cloudflare next build`.
import { spawnSync } from "node:child_process";

const result = spawnSync("npx", ["next", "build"], {
  stdio: "inherit",
  shell: process.platform === "win32",
  env: { ...process.env, DEPLOY_TARGET: "cloudflare" },
});
process.exit(result.status ?? 1);
