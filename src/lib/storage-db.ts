import "server-only";
import { db } from "./db";
import {
  assertValidStorageKey,
  storageKeyOwner,
  type FileStorage,
} from "./storage";

/** Files in the Upload table. The owner (userId) comes from the key, so a user's files go with them. */
export const dbStorage: FileStorage = {
  async put(key, bytes, contentType) {
    const userId = storageKeyOwner(key);
    await db.upload.create({
      data: {
        key,
        userId,
        bytes: bytes as Uint8Array<ArrayBuffer>,
        contentType,
      },
    });
  },
  async get(key) {
    assertValidStorageKey(key);
    const row = await db.upload.findUnique({ where: { key } });
    return row
      ? { bytes: new Uint8Array(row.bytes), contentType: row.contentType }
      : null;
  },
  async delete(key) {
    assertValidStorageKey(key);
    await db.upload.deleteMany({ where: { key } });
  },
};

export function getStorage(): FileStorage {
  return dbStorage;
}
