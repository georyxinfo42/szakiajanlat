// File storage for the Cloudflare Worker: the R2 bucket bound as UPLOADS (wrangler.jsonc).
// Replaces storage-runtime.ts in the Worker build (DEPLOY_TARGET=cloudflare, see next.config.ts).
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { assertValidStorageKey, type FileStorage } from "./storage";

export function createR2Storage(bucket: R2Bucket): FileStorage {
  return {
    async put(key, bytes, contentType) {
      assertValidStorageKey(key);
      await bucket.put(key, bytes, { httpMetadata: { contentType } });
    },
    async get(key) {
      assertValidStorageKey(key);
      const obj = await bucket.get(key);
      if (!obj) return null;
      return {
        bytes: new Uint8Array(await obj.arrayBuffer()),
        contentType: obj.httpMetadata?.contentType ?? "application/octet-stream",
      };
    },
    async delete(key) {
      assertValidStorageKey(key);
      await bucket.delete(key);
    },
  };
}

export function getStorage(): FileStorage {
  const { env } = getCloudflareContext();
  if (!env.UPLOADS) throw new Error("Az UPLOADS (R2) binding hiányzik – lásd wrangler.jsonc és DEPLOY.md.");
  return createR2Storage(env.UPLOADS);
}
