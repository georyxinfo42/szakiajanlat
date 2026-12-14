import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createLocalStorage } from "./storage-runtime";
import { isValidStorageKey, type FileStorage, type StoredFile } from "./storage";
import { checkLogoUpload, logoDataUrl, logoKeyFromParams, logoUrl, removeLogo, storeLogo } from "./logo";

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const JPG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const file = (bytes: Uint8Array, type: string, name = "logo") => new File([bytes as BlobPart], name, { type });

const dirs: string[] = [];
function tmpStorage() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "szaki-storage-"));
  dirs.push(dir);
  return { dir, storage: createLocalStorage(dir) };
}
afterEach(() => {
  for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

/** In-memory FileStorage, the same contract the R2 implementation fulfils. */
function memoryStorage(): FileStorage & { files: Map<string, StoredFile> } {
  const files = new Map<string, StoredFile>();
  return {
    files,
    async put(key, bytes, contentType) {
      files.set(key, { bytes, contentType });
    },
    async get(key) {
      return files.get(key) ?? null;
    },
    async delete(key) {
      files.delete(key);
    },
  };
}

describe("storage keys", () => {
  it("accepts logo keys and refuses anything that could leave the folder", () => {
    expect(isValidStorageKey("logos/cmabc123/AbC_d-0123456789.png")).toBe(true);
    for (const bad of [
      "logos/../etc/passwd.png",
      "logos/abc/../../x.png",
      "/logos/abc/0123456789.png",
      "logos\\abc\\0123456789.png",
      "logos/abc/0123456789.svg",
      "logos/ABC/0123456789.png",
      "logos/abc/short.png",
      "",
    ])
      expect(isValidStorageKey(bad), bad).toBe(false);
  });
});

describe("local file storage", () => {
  it("stores, reads back with content type, deletes; missing keys are null", async () => {
    const { dir, storage } = tmpStorage();
    const key = "logos/user1/0123456789abcdef.png";
    await storage.put(key, PNG, "image/png");
    expect(fs.existsSync(path.join(dir, "logos", "user1", "0123456789abcdef.png"))).toBe(true);
    const got = await storage.get(key);
    expect(got?.contentType).toBe("image/png");
    expect(Array.from(got!.bytes)).toEqual(Array.from(PNG));
    await storage.delete(key);
    expect(await storage.get(key)).toBeNull();
    await storage.delete(key); // no error when already gone
  });

  it("refuses invalid keys", async () => {
    const { storage } = tmpStorage();
    await expect(storage.put("logos/../x.png", PNG, "image/png")).rejects.toThrow(/invalid storage key/);
    await expect(storage.get("../../secret.png")).rejects.toThrow(/invalid storage key/);
  });
});

describe("logo upload", () => {
  it("accepts real PNG and JPG", async () => {
    expect(await checkLogoUpload(file(PNG, "image/png"))).toHaveProperty("logo.contentType", "image/png");
    expect(await checkLogoUpload(file(JPG, "image/jpeg"))).toHaveProperty("logo.contentType", "image/jpeg");
  });

  it("rejects other types, oversize files and mismatched signatures", async () => {
    expect(await checkLogoUpload(file(PNG, "image/webp"))).toEqual({ error: "Csak PNG vagy JPG kép tölthető fel." });
    expect(await checkLogoUpload(file(new Uint8Array(500 * 1024 + 1), "image/png"))).toEqual({
      error: "A logó legfeljebb 500 KB lehet.",
    });
    expect(await checkLogoUpload(file(JPG, "image/png"))).toEqual({ error: "A fájl nem érvényes PNG vagy JPG kép." });
    expect(await checkLogoUpload(file(new TextEncoder().encode("<svg>"), "image/jpeg"))).toHaveProperty("error");
  });

  it("stores under a fresh random key per upload, maps to a public URL and back", async () => {
    const storage = memoryStorage();
    const a = await storeLogo(storage, "user1", { bytes: PNG, contentType: "image/png" });
    const b = await storeLogo(storage, "user1", { bytes: JPG, contentType: "image/jpeg" });
    expect(a).toMatch(/^logos\/user1\/[A-Za-z0-9_-]+\.png$/);
    expect(b).toMatch(/\.jpg$/);
    expect(a).not.toBe(b);
    const url = logoUrl(a)!;
    expect(url).toMatch(/^\/logo\/user1\/[A-Za-z0-9_-]+\.png$/);
    const [, , userId, name] = url.split("/");
    expect(logoKeyFromParams(userId, name)).toBe(a);
    expect(logoKeyFromParams("..", "x.png")).toBeNull();
    expect(logoUrl(null)).toBeNull();
  });

  it("removeLogo deletes, ignores empty keys and never throws", async () => {
    const storage = memoryStorage();
    const key = await storeLogo(storage, "user1", { bytes: PNG, contentType: "image/png" });
    await removeLogo(storage, null);
    await removeLogo(storage, key);
    expect(storage.files.size).toBe(0);
    const failing = { ...memoryStorage(), delete: async () => Promise.reject(new Error("R2 down")) };
    await expect(removeLogo(failing, key)).resolves.toBeUndefined();
  });

  it("logoDataUrl gives a data URL for the PDF, null when missing", async () => {
    const storage = memoryStorage();
    const key = await storeLogo(storage, "user1", { bytes: PNG, contentType: "image/png" });
    expect(await logoDataUrl(storage, key)).toBe(`data:image/png;base64,${Buffer.from(PNG).toString("base64")}`);
    expect(await logoDataUrl(storage, "logos/user1/0123456789abcdef.png")).toBeNull();
    expect(await logoDataUrl(storage, null)).toBeNull();
  });
});
