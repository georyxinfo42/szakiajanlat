// Beta runs without R2: the Worker must work with no UPLOADS binding, logo upload switched off.
import fs from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";

const ctx = vi.hoisted(() => ({ env: {} as Record<string, unknown> }));
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => ctx }));

import { getStorage } from "@/lib/storage-runtime.workerd";
import { LOGO_UPLOAD_SOON } from "@/lib/logo-text";

describe("Worker file storage is optional", () => {
  beforeEach(() => {
    ctx.env = {};
  });

  it("getStorage() is null without an UPLOADS binding", () => {
    expect(getStorage()).toBeNull();
  });

  it("getStorage() uses the R2 bucket when one is bound", async () => {
    const put = vi.fn();
    ctx.env = { UPLOADS: { put, get: vi.fn(), delete: vi.fn() } };
    const storage = getStorage();
    expect(storage).not.toBeNull();
    await storage!.put(
      "logos/u1/abcdefgh12.png",
      new Uint8Array([1]),
      "image/png",
    );
    expect(put).toHaveBeenCalledOnce();
  });

  it("wrangler.jsonc binds no R2 bucket for the beta", () => {
    const active = fs
      .readFileSync("wrangler.jsonc", "utf8")
      .split("\n")
      .filter((l) => !l.trim().startsWith("//"))
      .join("\n");
    expect(active).not.toContain("r2_buckets");
  });

  it("the profile shows the Hungarian note and the action refuses uploads without storage", () => {
    expect(LOGO_UPLOAD_SOON).toBe("Logó feltöltés hamarosan");
    expect(
      fs.readFileSync("src/app/app/profil/profile-form.tsx", "utf8"),
    ).toMatch(/!logoUploadEnabled[\s\S]*LOGO_UPLOAD_SOON/);
    const action = fs.readFileSync("src/app/app/profil/actions.ts", "utf8");
    expect(action).toMatch(
      /if \(!storage\) return \{ errors: \{ logo: LOGO_UPLOAD_SOON \} \}/,
    );
    expect(fs.readFileSync("src/app/app/profil/page.tsx", "utf8")).toContain(
      "logoUploadEnabled={getStorage() !== null}",
    );
    expect(
      fs.readFileSync("src/app/logo/[userId]/[file]/route.ts", "utf8"),
    ).toContain("getStorage()?.get(key)");
  });
});
