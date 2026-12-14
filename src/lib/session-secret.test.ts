import { describe, expect, it } from "vitest";
import { sessionIdFor, sessionSecret } from "./session-secret";

const STRONG = "x".repeat(32);

describe("SESSION_SECRET", () => {
  it("production refuses to run without a secret", () => {
    expect(() => sessionSecret({ NODE_ENV: "production" })).toThrow(/SESSION_SECRET nincs beállítva/);
    expect(() => sessionSecret({ NODE_ENV: "production", SESSION_SECRET: "" })).toThrow(/nincs beállítva/);
  });

  it("refuses short secrets in every environment", () => {
    expect(() => sessionSecret({ NODE_ENV: "production", SESSION_SECRET: "x".repeat(31) })).toThrow(/túl rövid/);
    expect(() => sessionSecret({ NODE_ENV: "development", SESSION_SECRET: "rovid" })).toThrow(/túl rövid/);
  });

  it("uses the configured secret, and a fixed fallback only outside production", () => {
    expect(sessionSecret({ NODE_ENV: "production", SESSION_SECRET: STRONG })).toBe(STRONG);
    expect(sessionSecret({ NODE_ENV: "development" })).toMatch(/dev-only/);
    expect(sessionSecret({ NODE_ENV: "test" })).toMatch(/dev-only/);
  });
});

describe("session ids", () => {
  it("are a keyed hash: stable per secret, different across secrets, never the token itself", () => {
    const token = "random-cookie-token";
    const a = sessionIdFor(token, STRONG);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(sessionIdFor(token, STRONG)).toBe(a);
    expect(sessionIdFor(token, "y".repeat(32))).not.toBe(a);
    expect(a).not.toContain(token);
  });
});
