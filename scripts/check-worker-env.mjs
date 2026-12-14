// Runs after `opennextjs-cloudflare build`. OpenNext copies the values from the local .env* files
// into the Worker bundle (.open-next/cloudflare/next-env.mjs). Secrets must come from Cloudflare
// (wrangler secrets / dashboard) instead, so the build fails if any of them ended up in the bundle.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

// development-only settings that are harmless (and unused) in the Worker
const ALLOWED = new Set(["DATABASE_URL", "UPLOAD_DIR", "NEXTJS_ENV"]);

const file = path.resolve(import.meta.dirname, "../.open-next/cloudflare/next-env.mjs");
if (!fs.existsSync(file)) {
  console.error(`check-worker-env: ${file} not found – run the Worker build first.`);
  process.exit(1);
}
const modes = await import(pathToFileURL(file).href);
const leaked = new Set();
for (const vars of Object.values(modes)) for (const key of Object.keys(vars ?? {})) if (!ALLOWED.has(key)) leaked.add(key);

if (leaked.size > 0) {
  console.error(
    [
      "",
      `HIBA: a helyi .env fájl(ok)ból ezek a változók bekerülnének a Worker kódjába: ${[...leaked].join(", ")}`,
      "A titkokat ne a .env-be tedd a telepítéshez, hanem Cloudflare-en állítsd be (DEPLOY.md, 5. lépés),",
      "majd töröld őket a .env-ből (vagy telepíts a Cloudflare build-szerverről). A build leállt.",
      "",
    ].join("\n"),
  );
  fs.rmSync(path.resolve(import.meta.dirname, "../.open-next"), { recursive: true, force: true });
  process.exit(1);
}
console.log("check-worker-env: no secrets from .env files in the Worker bundle.");
