import "server-only";
import { ruleParser } from "./rule-parser";
import { createClaudeParser } from "./claude-parser";
import type { CatalogEntry, ParseResult } from "./types";

export type { CatalogEntry, ParseResult, ParsedItem } from "./types";

/**
 * Parses dictated/typed job text into line items.
 * Uses Claude when ANTHROPIC_API_KEY is set; otherwise (or on any error) the rule-based parser.
 */
export async function parseJobText(text: string, catalog: CatalogEntry[]): Promise<ParseResult> {
  if (process.env.ANTHROPIC_API_KEY) {
    try {
      const res = await createClaudeParser().parse(text, catalog);
      if (res.items.length > 0) return res;
    } catch (e) {
      console.warn("[parser] Claude parser failed, falling back to rules:", e instanceof Error ? e.message : e);
    }
  }
  return ruleParser.parse(text, catalog);
}
