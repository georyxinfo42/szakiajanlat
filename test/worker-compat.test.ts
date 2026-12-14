// Static checks for code that cannot run in the Cloudflare Worker.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === "generated" ? [] : sourceFiles(p);
    return /\.(ts|tsx)$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) ? [p] : [];
  });
}
const rel = (p: string) => path.relative(process.cwd(), p).replaceAll("\\", "/");
const files = sourceFiles(path.join(process.cwd(), "src"));

// a static (non type-only) import of the module
const staticImport = (mod: string) =>
  new RegExp(`^\\s*import\\s+(?!type\\b)[^;]*from\\s+["']${mod.replace(/[/.]/g, "\\$&")}["']`, "m");

describe("Worker compatibility", () => {
  it("react-pdf is only loaded in the browser (pdf-button.tsx, on click)", () => {
    // react-pdf needs a file system, runtime wasm compilation and React's client internals
    const offenders = files.filter((f) => {
      const src = fs.readFileSync(f, "utf8");
      return (
        rel(f) !== "src/lib/pdf/quote-pdf.tsx" &&
        (staticImport("@react-pdf/renderer").test(src) || /from\s+["'](@\/lib\/pdf|\.\/pdf|\.)\/quote-pdf["']/.test(src.replace(/import\s+type[^;]*;/g, "")))
      );
    });
    expect(offenders.map(rel)).toEqual([]);
  });

  it("the native SQLite driver and node:fs stay in Node-only modules", () => {
    const nodeOnly = new Set(["src/lib/db-runtime.ts", "src/lib/storage-runtime.ts"]);
    const offenders = files.filter((f) => {
      const src = fs.readFileSync(f, "utf8");
      return (
        !nodeOnly.has(rel(f)) &&
        (/@prisma\/adapter-better-sqlite3|better-sqlite3/.test(src) || staticImport("node:fs").test(src) || staticImport("node:fs/promises").test(src))
      );
    });
    expect(offenders.map(rel)).toEqual([]);
  });

  it("runtime modules are imported only by their alias (the Worker build swaps that exact name)", () => {
    const offenders = files.filter((f) =>
      /from\s+["'](\.{1,2}\/[^"']*|@\/lib\/)(db|storage)-runtime\.?\w*["']/.test(
        fs.readFileSync(f, "utf8").replace(/from\s+["']@\/lib\/(db|storage)-runtime["']/g, ""),
      ),
    );
    expect(offenders.map(rel)).toEqual([]);
  });

  it("every Node-only runtime module has a Worker counterpart wired in next.config.ts", () => {
    const config = fs.readFileSync("next.config.ts", "utf8");
    for (const name of ["db-runtime", "storage-runtime"]) {
      expect(fs.existsSync(`src/lib/${name}.workerd.ts`)).toBe(true);
      expect(config).toContain(`"@/lib/${name}": "./src/lib/${name}.workerd.ts"`);
    }
  });
});
