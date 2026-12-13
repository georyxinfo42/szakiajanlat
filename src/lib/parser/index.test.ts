import { describe, it, expect, vi, afterEach } from "vitest";
import type { ParseResult } from "./types";

const parse = vi.fn<() => Promise<ParseResult>>();
vi.mock("./claude-parser", () => ({ createClaudeParser: () => ({ parse }) }));

const { parseJobText } = await import("./index");

const catalog = [
  { id: "c1", name: "Falburkolás (csempézés)", unit: "m²", materialPrice: 0, laborPrice: 9000, keywords: ["csempe"] },
];

afterEach(() => {
  vi.unstubAllEnvs();
  parse.mockReset();
});

describe("parseJobText engine selection", () => {
  it("uses rules when there is no API key", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const r = await parseJobText("10 m2 csempézés", catalog);
    expect(r.engine).toBe("rules");
    expect(parse).not.toHaveBeenCalled();
    expect(r.items[0]).toMatchObject({ catalogItemId: "c1", quantity: 10 });
  });

  it("uses Claude when a key is set and it returns items", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "test");
    const claudeResult: ParseResult = { items: [{ name: "x", unit: "db", quantity: 1, materialUnitPrice: 0, laborUnitPrice: 0, catalogItemId: null, sourceText: "x" }], unmatched: [], engine: "claude" };
    parse.mockResolvedValue(claudeResult);
    expect(await parseJobText("bármi", catalog)).toBe(claudeResult);
  });

  it("falls back to rules when Claude throws", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "test");
    vi.spyOn(console, "warn").mockImplementation(() => {});
    parse.mockRejectedValue(new Error("timeout"));
    const r = await parseJobText("10 m2 csempézés", catalog);
    expect(r.engine).toBe("rules");
    expect(r.items).toHaveLength(1);
  });

  it("falls back to rules when Claude finds nothing", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "test");
    parse.mockResolvedValue({ items: [], unmatched: ["?"], engine: "claude" });
    const r = await parseJobText("10 m2 csempézés", catalog);
    expect(r.engine).toBe("rules");
  });
});
