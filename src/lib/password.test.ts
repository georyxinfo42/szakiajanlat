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
