import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword } from "./password";

describe("password hashing", () => {
  it("verifies the correct password and rejects a wrong one", async () => {
    const h = await hashPassword("titkos-jelszo");
    expect(h.startsWith("scrypt$")).toBe(true);
    expect(await verifyPassword("titkos-jelszo", h)).toBe(true);
    expect(await verifyPassword("rossz", h)).toBe(false);
  });
  it("rejects malformed hashes", async () => {
    expect(await verifyPassword("x", "garbage")).toBe(false);
  });
});

describe("verifyPasswordOrDummy", () => {
  it("is false for an unknown user (no stored hash), even with any password", async () => {
    const { verifyPasswordOrDummy } = await import("./password");
    expect(await verifyPasswordOrDummy("barmi123", null)).toBe(false);
    expect(await verifyPasswordOrDummy("", undefined)).toBe(false);
  });

  it("checks real hashes normally", async () => {
    const { hashPassword, verifyPasswordOrDummy } = await import("./password");
    const h = await hashPassword("titkos-jelszo");
    expect(await verifyPasswordOrDummy("titkos-jelszo", h)).toBe(true);
    expect(await verifyPasswordOrDummy("rossz", h)).toBe(false);
  });

  it("takes about as long for unknown users as for real ones (no e-mail enumeration by timing)", async () => {
    const { hashPassword, verifyPasswordOrDummy } = await import("./password");
    const h = await hashPassword("x");
    const time = async (stored: string | null) => {
      const t = performance.now();
      for (let i = 0; i < 5; i++) await verifyPasswordOrDummy("probajelszo", stored);
      return performance.now() - t;
    };
    const real = await time(h);
    const dummy = await time(null);
    expect(dummy).toBeGreaterThan(real * 0.4);
  });
});
