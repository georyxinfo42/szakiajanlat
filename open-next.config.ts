import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// The app has no ISR / revalidation: every app page is per-user and dynamic.
// Prerendered pages (landing, login …) are served read-only from the Worker's static assets,
// so no R2/KV cache bucket is needed. Next.js still tries to write a cache entry after serving a
// prerendered page; the read-only cache logs that as an error on every request, so writes are
// ignored quietly here instead.
const readOnlyCache: typeof staticAssetsCache = Object.assign(Object.create(staticAssetsCache), {
  set: async () => {},
  delete: async () => {},
});

const config = defineCloudflareConfig({
  incrementalCache: readOnlyCache,
  enableCacheInterception: true,
});

// `next build` for the Worker: sets DEPLOY_TARGET=cloudflare so next.config.ts swaps in the
// Workers-specific modules. See scripts/build-worker.mjs.
config.buildCommand = "node scripts/build-worker.mjs";

export default config;
