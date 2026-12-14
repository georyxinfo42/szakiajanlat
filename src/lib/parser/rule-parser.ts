import { replaceNumberWords } from "./numbers";
import type { CatalogEntry, ParsedItem, ParseResult, QuoteTextParser } from "./types";

/** Removes Hungarian accents so "csempezes" and "csempézés" match. */
export function fold(s: string): string {
  return s
    .toLowerCase()
    .replace(/[áà]/g, "a")
    .replace(/[éè]/g, "e")
    .replace(/[í]/g, "i")
    .replace(/[óöő]/g, "o")
    .replace(/[úüű]/g, "u");
}

/** canonical unit tokens used internally -> display unit */
const UNIT_DISPLAY: Record<string, string> = {
  m2: "m²",
  fm: "fm",
  m3: "m³",
  db: "db",
  ora: "óra",
  nap: "nap",
  kg: "kg",
  alkalom: "alkalom",
  klt: "klt",
  liter: "l",
};

const DISPLAY_TO_TOKEN: Record<string, string> = Object.fromEntries(
  Object.entries(UNIT_DISPLAY).map(([k, v]) => [v, k]),
);

// Unicode-aware word boundaries (\b does not understand accented letters)
const L = String.raw`(?<![\p{L}\d])`;
const R = String.raw`(?![\p{L}\d])`;
const w = (src: string) => new RegExp(`${L}(?:${src})${R}`, "gu");

/**
 * Normalize text but keep accents (for display): numbers, decimal commas, units, dimensions.
 * Unit words become ASCII tokens: m2, m3, fm, db, ora, nap, kg, alkalom, liter.
 */
export function normalize(input: string): string {
  let s = replaceNumberWords(input.toLowerCase());
  // decimal comma between digits -> dot ("12,5" -> "12.5")
  s = s.replace(/(\d),(\d)/g, "$1.$2");
  // thousands grouping before currency: "9 500 ft" -> "9500 ft"
  s = s.replace(/(\d{1,3}(?:[ .]\d{3})+)(?=\s*(?:ft|forint))/gu, (m) => m.replace(/[ .]/g, ""));
  // dimensions "3x4 méteres" / "3-szor 4" -> area in m2
  s = s.replace(
    new RegExp(String.raw`(\d+(?:\.\d+)?)\s*(?:x|×|\*|-?szor|-?szer)\s*(\d+(?:\.\d+)?)\s*(?:m${R}|m[eé]ter\p{L}*)?`, "gu"),
    (_m, a: string, b: string) => ` ${Math.round(Number(a) * Number(b) * 100) / 100} m2 `,
  );
  const units: [RegExp, string][] = [
    [w(String.raw`n[eé]gyzetm[eé]ter\p{L}*|nm|m2|m²`), " m2 "],
    [w(String.raw`k[oöő]bm[eé]ter\p{L}*|m3|m³`), " m3 "],
    [w(String.raw`foly[oó]m[eé]ter\p{L}*|fm`), " fm "],
    [w(String.raw`m[eé]ter\p{L}*`), " fm "],
    [w(String.raw`darab\p{L}*|db`), " db "],
    [w(String.raw`[oó]r[aá](?:t|ig|nyi|s|ban)?`), " ora "],
    [w(String.raw`nap(?:ot|ig|nyi|os)?`), " nap "],
    [w(String.raw`kil[oó](?:gramm)?\p{L}*|kg`), " kg "],
    [w(String.raw`alkal(?:om|mat|ommal)`), " alkalom "],
    [w(String.raw`liter\p{L}*|l`), " liter "],
  ];
  for (const [re, tok] of units) s = s.replace(re, tok);
  return s.replace(/\s+/g, " ").trim();
}

const SPLIT = new RegExp(
  String.raw`(?<!\d)\.|\.(?!\d)|[;!?\n]|,|${L}(?:és|es|meg|plusz|valamint|továbbá|tovabba|aztán|aztan|utána|utana|illetve)${R}`,
  "u",
);

/** Split into job segments: sentences, commas, and connectives like "és", "meg", "plusz". */
export function splitSegments(normalized: string): string[] {
  return normalized
    .split(SPLIT)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
}

type Extracted = { quantity: number | null; unit: string | null; price: number | null; rest: string };

export function extractNumbers(segment: string): Extracted {
  let rest = ` ${segment} `;
  let price: number | null = null;
  const priceRe = /(\d+(?:\.\d+)?)\s*(ezer\s*)?(?:ft|forint)\p{L}*/u;
  const pm = rest.match(priceRe);
  if (pm) {
    price = Number(pm[1]) * (pm[2] ? 1000 : 1);
    rest = rest.replace(pm[0], " ");
  }
  let quantity: number | null = null;
  let unit: string | null = null;
  // prefer "number + unit"
  const qu = rest.match(/(\d+(?:\.\d+)?)\s*(m2|m3|fm|db|ora|nap|kg|alkalom|liter)\b/);
  if (qu) {
    quantity = Number(qu[1]);
    unit = qu[2];
    rest = rest.replace(qu[0], " ");
  } else {
    const q = rest.match(/(\d+(?:\.\d+)?)/);
    if (q) {
      quantity = Number(q[1]);
      rest = rest.replace(q[0], " ");
    }
    const u = rest.match(/\b(m2|m3|fm|db|ora|nap|kg|alkalom|liter)\b/);
    if (u) {
      unit = u[1];
      rest = rest.replace(u[0], " ");
    }
  }
  // "0 m2" or an absurd number is not a usable amount: treat it as not stated (default 1 later)
  if (quantity != null && !(Number.isFinite(quantity) && quantity > 0)) quantity = null;
  if (price != null && !Number.isFinite(price)) price = null;
  return { quantity, unit, price, rest: rest.replace(/\s+/g, " ").trim() };
}

type PreparedEntry = CatalogEntry & { folded: string[]; stems: string[]; unitToken: string };

function prepare(catalog: CatalogEntry[]): PreparedEntry[] {
  return catalog.map((c) => ({
    ...c,
    folded: c.keywords.map((k) => fold(k.trim())).filter((k) => k.length >= 2),
    stems: fold(c.name)
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 5)
      .map((w) => w.slice(0, 5)),
    unitToken: DISPLAY_TO_TOKEN[c.unit] ?? fold(c.unit),
  }));
}

const MIN_SCORE = 4;

function score(seg: string, e: PreparedEntry, unit: string | null): { score: number; best: string } {
  let total = 0;
  let best = "";
  for (const k of e.folded) {
    if (seg.includes(k)) {
      total += k.length;
      if (k.length > best.length) best = k;
    }
  }
  for (const st of e.stems) if (seg.includes(st)) total += 2;
  if (unit && unit === e.unitToken) total += 1;
  return { score: total, best };
}

function bestMatch(seg: string, entries: PreparedEntry[], unit: string | null) {
  let top: { entry: PreparedEntry; score: number; best: string } | null = null;
  for (const e of entries) {
    const s = score(seg, e, unit);
    if (s.score >= MIN_SCORE && (!top || s.score > top.score)) top = { entry: e, ...s };
  }
  return top;
}

function capitalize(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

const FILLER = w(
  "kell|kellene|szeretne|szeretnénk|lesz|van|a|az|egy|is|meg|kb|körülbelül|nagyjából|összesen|munka|munkát|csinálni|elvégezni|kérek|kérne|kérem",
);

/** Rule-based Hungarian parser: keywords, quantities and units. Deterministic, no network. */
export function parseRules(text: string, catalog: CatalogEntry[]): ParseResult {
  const entries = prepare(catalog);
  const segments = splitSegments(normalize(text));
  const items: (ParsedItem & { hadQty: boolean; matchedKeyword: string })[] = [];
  const unmatched: string[] = [];

  for (const seg of segments) {
    const ex = extractNumbers(seg);
    const m = bestMatch(fold(seg), entries, ex.unit);
    const prev = items[items.length - 1];

    if (!m) {
      const meaningful = ex.rest.replace(FILLER, " ").replace(/\s+/g, " ").trim();
      // only a quantity (e.g. "csempézés, 15 négyzetméter") -> give it to the previous line
      if (prev && !prev.hadQty && ex.quantity != null && meaningful.length < 3) {
        prev.quantity = ex.quantity;
        prev.hadQty = true;
        if (ex.unit) prev.unit = UNIT_DISPLAY[ex.unit] ?? prev.unit;
        if (ex.price != null) prev.laborUnitPrice = ex.price;
        continue;
      }
      if (ex.quantity != null && meaningful.length >= 3) {
        items.push({
          name: capitalize(meaningful),
          unit: ex.unit ? UNIT_DISPLAY[ex.unit] : "db",
          quantity: ex.quantity,
          materialUnitPrice: 0,
          laborUnitPrice: ex.price ?? 0,
          catalogItemId: null,
          sourceText: seg,
          hadQty: true,
          matchedKeyword: "",
        });
      } else if (meaningful.length >= 3) {
        unmatched.push(seg);
      }
      continue;
    }

    // "glettelés és festés" -> second half already covered by "Glettelés + festés"
    if (prev && ex.quantity == null && m.best && fold(prev.name).includes(m.best)) continue;
    // same item mentioned twice without new quantity
    if (prev && prev.catalogItemId === m.entry.id && ex.quantity == null) continue;

    const qty = ex.quantity ?? 1;
    items.push({
      name: m.entry.name,
      unit: m.entry.unit,
      quantity: qty,
      materialUnitPrice: m.entry.materialPrice,
      laborUnitPrice: ex.price ?? m.entry.laborPrice,
      catalogItemId: m.entry.id,
      sourceText: seg,
      hadQty: ex.quantity != null,
      matchedKeyword: m.best,
    });
  }

  // "20 négyzetméter glettelés és festés, és a mennyezet is" -> items without own quantity inherit the
  // quantity of the first preceding line with the same unit (common in dictation)
  for (let i = 1; i < items.length; i++) {
    const it = items[i];
    if (it.hadQty) continue;
    const donor = items.slice(0, i).reverse().find((p) => p.hadQty && p.unit === it.unit && it.unit !== "db");
    if (donor && (it.unit === "m²" || it.unit === "fm")) it.quantity = donor.quantity;
  }

  return {
    items: items.map((it) => ({
      name: it.name,
      unit: it.unit,
      quantity: it.quantity,
      materialUnitPrice: it.materialUnitPrice,
      laborUnitPrice: it.laborUnitPrice,
      catalogItemId: it.catalogItemId,
      sourceText: it.sourceText,
    })),
    unmatched,
    engine: "rules",
  };
}

export const ruleParser: QuoteTextParser = {
  parse: async (text, catalog) => parseRules(text, catalog),
};
