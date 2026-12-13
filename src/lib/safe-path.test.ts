import { describe, it, expect } from "vitest";
import { safeAppPath } from "./safe-path";

describe("safeAppPath", () => {
  it.each(["/app", "/app/ajanlatok/abc123", "/app/jarmuvek/x_y-z", "/app?idoszak=ev"])("allows %s", (p) => {
    expect(safeAppPath(p)).toBe(p);
  });

  it.each([
    "//evil.com",
    "https://evil.com/app",
    "/app\\@evil.com",
    "/apple",
    "/app/../belepes",
    "javascript:alert(1)",
    "/app/ajanlatok/<script>",
    "",
  ])("rejects %s", (p) => {
    expect(safeAppPath(p, "/app/ertesitesek")).toBe("/app/ertesitesek");
  });
});
