// House style: no en dash (–) or em dash (—) as a separator or pause in anything a user reads
// (pages, app UI, messages, PDF, legal pages, price-list data). Write a period, a comma or "és".
// Hyphens in compound words (Excel-gyötrés) are fine. Code comments are not checked.
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const DASH = /[–—]/;
const root = path.resolve(__dirname, "..");

function files(dir: string, re: RegExp): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    if (d.isDirectory()) return d.name === "generated" ? [] : files(p, re);
    return re.test(d.name) && !/\.test\.tsx?$/.test(d.name) ? [p] : [];
  });
}

const TEXT_KINDS = new Set([
  ts.SyntaxKind.StringLiteral,
  ts.SyntaxKind.NoSubstitutionTemplateLiteral,
  ts.SyntaxKind.TemplateHead,
  ts.SyntaxKind.TemplateMiddle,
  ts.SyntaxKind.TemplateTail,
  ts.SyntaxKind.JsxText,
]);

/** Every string literal, template part and JSX text that contains a dash, as "file:line: text". */
export function dashedStrings(file: string, source: string): string[] {
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const found: string[] = [];
  const visit = (node: ts.Node) => {
    if (TEXT_KINDS.has(node.kind) && DASH.test(node.getText(sf))) {
      const { line } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
      found.push(`${path.relative(root, file)}:${line + 1}: ${node.getText(sf).trim().slice(0, 120)}`);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return found;
}

describe("no en/em dashes in user-facing text", () => {
  it("source code strings and JSX text (pages, UI, messages, PDF, legal pages)", () => {
    const found = files(path.join(root, "src"), /\.tsx?$/).flatMap((f) => dashedStrings(f, fs.readFileSync(f, "utf8")));
    expect(found).toEqual([]);
  });

  it("data files (default price lists)", () => {
    const found = files(path.join(root, "src", "data"), /\.json$/).filter((f) => DASH.test(fs.readFileSync(f, "utf8")));
    expect(found).toEqual([]);
  });

  it("the check itself finds dashes in strings and JSX, but not in comments or compound words", () => {
    const sample = [
      "// comment – fine",
      'const a = "Excel-gyötrés";',
      'const b = "rossz – mondat";',
      "const c = `sablon — ${a}`;",
      "const d = <p>Szöveg – itt</p>;",
    ].join("\n");
    expect(dashedStrings(path.join(root, "x.tsx"), sample).map((s) => s.split(":")[1])).toEqual(["3", "4", "5"]);
  });
});
