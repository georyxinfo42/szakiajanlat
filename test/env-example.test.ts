// Every environment variable the app reads must be documented in .env.example
// (and the Worker's secrets in .dev.vars.example), each with a comment.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function files(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === "generated" ? [] : files(p);
    return /\.(ts|tsx|mjs)$/.test(e.name) && !/\.test\./.test(e.name) ? [p] : [];
  });
}

// Set by Node/Next or by our own build script, not by the person deploying
const INTERNAL = new Set(["NODE_ENV", "DEPLOY_TARGET", "DEBUG", "NEXT_RUNTIME"]);

const used = new Set<string>();
for (const f of [...files("src"), "prisma.config.ts", "next.config.ts"]) {
  for (const m of fs.readFileSync(f, "utf8").matchAll(/process\.env\.([A-Z][A-Z0-9_]*)/g)) used.add(m[1]);
}
for (const k of INTERNAL) used.delete(k);

/** variable -> the comment lines just above it ("# KEY=" or "KEY=") */
function documented(file: string) {
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  const out = new Map<string, string>();
  lines.forEach((l, i) => {
    const m = /^#?\s*([A-Z][A-Z0-9_]*)=/.exec(l);
    if (!m) return;
    const comment: string[] = [];
    for (let j = i - 1; j >= 0 && lines[j].startsWith("#") && !/^#?\s*[A-Z][A-Z0-9_]*=/.test(lines[j]); j--) comment.push(lines[j]);
    out.set(m[1], comment.join(" "));
  });
  return out;
}

describe(".env.example", () => {
  const doc = documented(".env.example");

  it("lists every variable the app reads, each with a Hungarian comment", () => {
    expect(used.size).toBeGreaterThanOrEqual(3);
    for (const k of used) {
      expect(doc.has(k), `${k} hiányzik a .env.example-ből`).toBe(true);
      expect(doc.get(k)!.length, `${k}: nincs megjegyzés`).toBeGreaterThan(20);
      expect(doc.get(k)).toMatch(/[áéíóöőúüű]/i); // Hungarian
    }
  });

  it("keeps secrets commented out (a .env secret would be baked into the Worker)", () => {
    const text = fs.readFileSync(".env.example", "utf8");
    for (const k of ["SESSION_SECRET", "ANTHROPIC_API_KEY", "APP_URL"]) expect(text).not.toMatch(new RegExp(`^${k}=`, "m"));
  });

  it(".dev.vars.example documents the Worker's secrets", () => {
    const dv = documented(".dev.vars.example");
    for (const k of ["SESSION_SECRET", "ANTHROPIC_API_KEY", "APP_URL"]) expect(dv.has(k), k).toBe(true);
  });
});
