// The /sutik page says the app sets only the strictly necessary session cookie, so it needs no
// consent banner. This fails if code starts setting any other cookie or writing browser storage.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function files(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    if (d.isDirectory()) return d.name === "generated" ? [] : files(p);
    return /\.(ts|tsx)$/.test(d.name) && !/\.test\.tsx?$/.test(d.name) ? [p] : [];
  });
}

const src = files(path.resolve(__dirname, "../src")).map((f) => ({ f, text: fs.readFileSync(f, "utf8") }));

describe("cookies match the /sutik page", () => {
  it("only lib/session.ts sets cookies, and only the session cookie", () => {
    const setters = src.filter(({ text }) => /\.set\(\s*SESSION_COOKIE|cookies\(\)[\s\S]{0,200}\.set\(/.test(text));
    expect(setters.map(({ f }) => path.basename(f))).toEqual(["session.ts"]);
    const session = src.find(({ f }) => f.endsWith(path.join("lib", "session.ts")))!.text;
    const names = [...session.matchAll(/store\.set\(\s*([^,]+),/g)].map((m) => m[1].trim());
    expect(new Set(names)).toEqual(new Set(["SESSION_COOKIE"]));
  });

  it("no browser storage or document.cookie (would also be a cookie-like tracker)", () => {
    const bad = src.filter(({ text }) => /document\.cookie|localStorage|sessionStorage|indexedDB/.test(text));
    expect(bad.map(({ f }) => f)).toEqual([]);
  });
});
