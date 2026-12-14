import { describe, expect, it } from "vitest";
import { db } from "./db";
import { dbStorage } from "./storage-db";
import {
  isValidStorageKey,
  type FileStorage,
  type StoredFile,
} from "./storage";
import {
  checkLogoUpload,
  logoKeyFromParams,
  logoUrl,
  removeLogo,
  storeLogo,
} from "./logo";

const PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3,
]);
const JPG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const file = (bytes: Uint8Array, type: string, name = "logo") =>
  new File([bytes as BlobPart], name, { type });

/** In-memory FileStorage, the same contract the database implementation fulfils. */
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

describe("database file storage (Upload table)", () => {
  it("stores, reads back with content type, deletes; missing keys are null", async () => {
    const user = await db.user.create({
      data: {
        email: `logo${Date.now()}@t.hu`,
        passwordHash: "x",
        trialEndsAt: new Date(),
      },
    });
    const key = `logos/${user.id}/0123456789abcdef.png`;
    await dbStorage.put(key, PNG, "image/png");
    const got = await dbStorage.get(key);
    expect(got?.contentType).toBe("image/png");
    expect(Array.from(got!.bytes)).toEqual(Array.from(PNG));
    await dbStorage.delete(key);
    expect(await dbStorage.get(key)).toBeNull();
    await dbStorage.delete(key); // no error when already gone
  });

  it("a user's logos are deleted with the user", async () => {
    const user = await db.user.create({
      data: {
        email: `logo2${Date.now()}@t.hu`,
        passwordHash: "x",
        trialEndsAt: new Date(),
      },
    });
    const key = `logos/${user.id}/abcdef0123456789.jpg`;
    await dbStorage.put(key, JPG, "image/jpeg");
    await db.user.delete({ where: { id: user.id } });
    expect(await dbStorage.get(key)).toBeNull();
  });

  it("refuses invalid keys", async () => {
    await expect(
      dbStorage.put("logos/../x.png", PNG, "image/png"),
    ).rejects.toThrow(/invalid storage key/);
    await expect(dbStorage.get("../../secret.png")).rejects.toThrow(
      /invalid storage key/,
    );
  });
});

describe("logo upload", () => {
  it("accepts real PNG and JPG", async () => {
    expect(await checkLogoUpload(file(PNG, "image/png"))).toHaveProperty(
      "logo.contentType",
      "image/png",
    );
    expect(await checkLogoUpload(file(JPG, "image/jpeg"))).toHaveProperty(
      "logo.contentType",
      "image/jpeg",
    );
  });

  it("rejects other types, oversize files and mismatched signatures", async () => {
    expect(await checkLogoUpload(file(PNG, "image/webp"))).toEqual({
      error: "Csak PNG, JPG vagy WebP kép tölthető fel.",
    });
    expect(
      await checkLogoUpload(
        file(new TextEncoder().encode("<svg/>"), "image/svg+xml"),
      ),
    ).toHaveProperty("error");
    expect(
      await checkLogoUpload(file(new Uint8Array(100 * 1024 + 1), "image/png")),
    ).toHaveProperty("error", expect.stringMatching(/legfeljebb 100 KB/));
    expect(await checkLogoUpload(file(JPG, "image/png"))).toEqual({
      error: "A fájl nem érvényes PNG vagy JPG kép.",
    });
    expect(
      await checkLogoUpload(
        file(new TextEncoder().encode("<svg>"), "image/jpeg"),
      ),
    ).toHaveProperty("error");
  });

  it("stores under a fresh random key per upload, maps to a public URL and back", async () => {
    const storage = memoryStorage();
    const a = await storeLogo(storage, "user1", {
      bytes: PNG,
      contentType: "image/png",
    });
    const b = await storeLogo(storage, "user1", {
      bytes: JPG,
      contentType: "image/jpeg",
    });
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
    const key = await storeLogo(storage, "user1", {
      bytes: PNG,
      contentType: "image/png",
    });
    await removeLogo(storage, null);
    await removeLogo(storage, key);
    expect(storage.files.size).toBe(0);
    const failing = {
      ...memoryStorage(),
      delete: async () => Promise.reject(new Error("database down")),
    };
    await expect(removeLogo(failing, key)).resolves.toBeUndefined();
  });
});
