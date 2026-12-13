export type CatalogEntry = {
  id: string;
  name: string;
  unit: string;
  materialPrice: number;
  laborPrice: number;
  keywords: string[];
};

export type ParsedItem = {
  name: string;
  unit: string;
  quantity: number;
  materialUnitPrice: number;
  laborUnitPrice: number;
  /** null when no catalog item matched (custom line) */
  catalogItemId: string | null;
  /** the piece of dictated text this line came from */
  sourceText: string;
};

export type ParseResult = {
  items: ParsedItem[];
  /** parts of the text that could not be turned into a line item */
  unmatched: string[];
  engine: "rules" | "claude";
};

export interface QuoteTextParser {
  parse(text: string, catalog: CatalogEntry[]): Promise<ParseResult>;
}
