// File storage for user uploads (logos). Get it with getStorage() from "@/lib/storage-runtime":
//   Node (dev, tests): local folder, see storage-runtime.ts
//   Cloudflare Worker: R2 bucket, see storage-runtime.workerd.ts (swapped in by next.config.ts)
export type StoredFile = { bytes: Uint8Array; contentType: string };

export interface FileStorage {
  put(key: string, bytes: Uint8Array, contentType: string): Promise<void>;
  /** null when the key does not exist */
  get(key: string): Promise<StoredFile | null>;
  /** no error when the key does not exist */
  delete(key: string): Promise<void>;
}

/**
 * Keys look like `logos/<userId>/<random>.png`. Anything else is refused before it reaches the
 * backend, so a key can never escape the storage folder (`..`, absolute paths, backslashes).
 */
const KEY_RE = /^[a-z]+\/[a-z0-9]{1,64}\/[A-Za-z0-9_-]{8,64}\.(png|jpg)$/;

export function isValidStorageKey(key: string): boolean {
  return KEY_RE.test(key);
}

export function assertValidStorageKey(key: string): void {
  if (!isValidStorageKey(key)) throw new Error(`invalid storage key: ${JSON.stringify(key)}`);
}
