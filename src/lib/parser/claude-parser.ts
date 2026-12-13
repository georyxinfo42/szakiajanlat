import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import type { CatalogEntry, ParseResult, QuoteTextParser } from "./types";

const ParsedSchema = z.object({
  items: z.array(
    z.object({
      catalogItemId: z.string().nullable(),
      name: z.string(),
      unit: z.string(),
      quantity: z.number(),
      laborUnitPrice: z.number().nullable(),
      sourceText: z.string(),
    }),
  ),
  unmatched: z.array(z.string()),
});

const SYSTEM = `You turn a Hungarian tradesperson's dictated job description into quote line items.
You receive the tradesperson's price list (catalog) as JSON and the dictated text.
For each piece of work mentioned:
- Pick the best matching catalog item and return its id in catalogItemId, its name and unit. If nothing fits, use catalogItemId null and write a short Hungarian name.
- quantity: the amount in the item's unit (e.g. "3x4 méteres" floor = 12 m², "két és fél óra" = 2.5). Default to 1 when no amount is given.
- laborUnitPrice: only if the text states a price per unit in forints, else null.
- sourceText: the part of the text this line came from.
Never invent work that is not mentioned. Put text you could not interpret into unmatched.`;

/** Claude-backed parser, used only when ANTHROPIC_API_KEY is set. */
export function createClaudeParser(client = new Anthropic()): QuoteTextParser {
  return {
    async parse(text: string, catalog: CatalogEntry[]): Promise<ParseResult> {
      const catalogJson = JSON.stringify(
        catalog.map((c) => ({ id: c.id, name: c.name, unit: c.unit, keywords: c.keywords })),
      );
      const response = await client.messages.parse(
        {
          model: "claude-opus-5-5",
          max_tokens: 4000,
          output_config: { effort: "low", format: zodOutputFormat(ParsedSchema) },
          system: SYSTEM,
          messages: [
            {
              role: "user",
              content: `<catalog>${catalogJson}</catalog>\n<dictation>${text}</dictation>`,
            },
          ],
        },
        { timeout: 20_000 },
      );
      if (response.stop_reason === "refusal" || !response.parsed_output) {
        throw new Error(`Claude parser returned no result (${response.stop_reason})`);
      }

      // Prices always come from the user's own catalog, never from the model.
      const byId = new Map(catalog.map((c) => [c.id, c]));
      const items = response.parsed_output.items
        .filter((i) => Number.isFinite(i.quantity) && i.quantity > 0)
        .map((i) => {
          const c = i.catalogItemId ? byId.get(i.catalogItemId) : undefined;
          return {
            name: c?.name ?? i.name.slice(0, 200),
            unit: c?.unit ?? (i.unit.slice(0, 20) || "db"),
            quantity: Math.round(i.quantity * 1000) / 1000,
            materialUnitPrice: c?.materialPrice ?? 0,
            laborUnitPrice: i.laborUnitPrice ?? c?.laborPrice ?? 0,
            catalogItemId: c?.id ?? null,
            sourceText: i.sourceText.slice(0, 300),
          };
        });
      return { items, unmatched: response.parsed_output.unmatched, engine: "claude" };
    },
  };
}
