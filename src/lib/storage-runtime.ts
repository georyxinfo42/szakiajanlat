// File storage for Node.js (development, tests): a local folder, UPLOAD_DIR or ./.data/uploads.
// The Worker build replaces this module with storage-runtime.workerd.ts (R2), see next.config.ts.
import fs from "node:fs/promises";
import path from "node:path";
import { assertValidStorageKey, type FileStorage } from "./storage";

const CONTENT_TYPES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
};

export function createLocalStorage(dir: string): FileStorage {
  const fileOf = (key: string) => {
    assertValidStorageKey(key);
    return path.join(dir, ...key.split("/"));
  };
  return {
    async put(key, bytes) {
      const file = fileOf(key);
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, bytes);
    },
    async get(key) {
      try {
        const bytes = new Uint8Array(await fs.readFile(fileOf(key)));
        return {
          bytes,
          contentType:
            CONTENT_TYPES[path.extname(key)] ?? "application/octet-stream",
        };
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw e;
      }
    },
    async delete(key) {
      await fs.rm(fileOf(key), { force: true });
    },
  };
}

/**
 * Always available in Node. Typed as nullable because the Worker build swaps in
 * storage-runtime.workerd.ts, where it is null without an R2 bucket: callers must handle that.
 */
export function getStorage(): FileStorage | null {
  return createLocalStorage(
    path.resolve(process.env.UPLOAD_DIR || ".data/uploads"),
  );
}
