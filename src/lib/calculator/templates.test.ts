import { describe, expect, it } from "vitest";
import { DEFAULT_CATALOG } from "../catalog-defaults";
import { TRADES, type TradeId } from "../trades";
import { bandDisplay } from "./band";
import { cleanAnswers, estimate, TEMPLATES, type Answers, type CalculatorTemplate } from "./templates";

/** Net unit price (material + labor) of every item key, from the default catalog or the template's `add`. */
function defaultPrices(trade: TradeId, t: CalculatorTemplate) {
  const prices = new Map<string, number>();
  for (const [key, ref] of Object.entries(t.items)) {
    // the real setup pairs by name first (lib/calculator/setup.ts); `add` is only the fallback
    const name = typeof ref === "string" ? ref : ref.add[0];
    const d = DEFAULT_CATALOG[trade].find((i) => i.name === name);
    if (d) prices.set(key, d.material + d.labor);
    else if (typeof ref !== "string") prices.set(key, ref.add[2] + ref.add[3]);
  }
  return prices;
}

/** Every combination of every question's values (sliders: every step), deduplicated after cleaning. */
function allAnswers(t: CalculatorTemplate): Answers[] {
  let combos: Record<string, string>[] = [{}];
  for (const q of t.questions) {
    const values =
      q.kind === "choice"
        ? q.options.map(([id]) => id)
        : Array.from({ length: Math.floor((q.max - q.min) / q.step) + 1 }, (_, i) => String(q.min + i * q.step));
    combos = combos.flatMap((c) => values.map((v) => ({ ...c, [q.id]: v })));
  }
  const seen = new Map<string, Answers>();
  for (const raw of combos) {
    const a = cleanAnswers(t, raw);
    if (a) seen.set(JSON.stringify(a), a);
  }
  return [...seen.values()];
}

describe("calculator templates", () => {
  it("cover all 11 trades", () => {
    expect(Object.keys(TEMPLATES).sort()).toEqual(TRADES.map((t) => t.id).sort());
  });

  for (const { id: trade } of TRADES) {
    const t = TEMPLATES[trade];

    it(`${trade}: every item key refers to an existing default item or brings its own`, () => {
      for (const [key, ref] of Object.entries(t.items)) {
        if (typeof ref === "string")
          expect(DEFAULT_CATALOG[trade].some((i) => i.name === ref), `${trade}.${key}: "${ref}" nincs az alap árlistában`).toBe(true);
        else expect(ref.add[2] + ref.add[3], `${trade}.${key}`).toBeGreaterThan(0);
      }
    });

    it(`${trade}: the defaults answer every question validly`, () => {
      expect(cleanAnswers(t, t.defaults)).not.toBeNull();
    });

    for (const vat of [27, 0]) {
      it(`${trade}: every answer combination gives a sound band (ÁFA ${vat}%)`, () => {
        const prices = defaultPrices(trade, t);
        const price = (k: string) => {
          const p = prices.get(k);
          if (p === undefined) throw new Error(`${trade}: unknown item key ${k}`);
          return p;
        };
        const combos = allAnswers(t);
        expect(combos.length).toBeGreaterThan(1);
        for (const a of combos) {
          const where = `${trade} ${JSON.stringify(a)}`;
          for (const [key] of t.lines(a)) expect(t.items[key], `${where}: ${key}`).toBeDefined();
          const e = estimate(t, a, price, vat);
          expect(Number.isInteger(e.min) && Number.isInteger(e.max), where).toBe(true);
          expect(e.min, where).toBeGreaterThan(0);
          expect(e.min, where).toBeLessThanOrEqual(e.max);
          expect(e.draft.length, where).toBeGreaterThan(0);
          // the draft (typical quantities, rounded to 0.1) lands in the band, within rounding tolerance
          const draftGross = e.draft.reduce((s, d) => s + d.quantity * price(d.key), 0) * (1 + vat / 100);
          const tol = e.draft.reduce((s, d) => s + 0.05 * price(d.key), 0) * (1 + vat / 100) + 1;
          expect(draftGross, where).toBeGreaterThanOrEqual(e.min - tol);
          expect(draftGross, where).toBeLessThanOrEqual(e.max + tol);
        }
      });
    }
  }
});

describe("cleanAnswers", () => {
  const t = TEMPLATES.klimaszerelo;
  it("rejects missing, unknown and out-of-range answers", () => {
    expect(cleanAnswers(t, {})).toBeNull();
    expect(cleanAnswers(t, { ...t.defaults, n: "9" })).toBeNull();
    expect(cleanAnswers(TEMPLATES.festo, { ...TEMPLATES.festo.defaults, m: "9999" })).toBeNull();
    expect(cleanAnswers(TEMPLATES.festo, { ...TEMPLATES.festo.defaults, m: "12.5" })).toBeNull();
  });
  it("ignores hidden questions (the default stays) and extra keys", () => {
    const a = cleanAnswers(t, { w: "t", n: "2", m: "bogus", evil: "x" });
    expect(a).toEqual({ ...t.defaults, w: "t", n: "2" });
  });
});

describe("bandDisplay", () => {
  const plain = (b: { kind: string; text: string }) => ({ ...b, text: b.text.replace(/\u00a0/g, " ") });
  it("exact, normal range and too-wide range", () => {
    expect(plain(bandDisplay(120000, 120000)).text).toBe("kb. 120 000 Ft");
    expect(plain(bandDisplay(100000, 180000))).toEqual({ kind: "range", text: "100 000 és 180 000 Ft között" });
    expect(bandDisplay(100000, 250000).kind).toBe("range");
    expect(plain(bandDisplay(100000, 260000))).toEqual({ kind: "from", text: "100 000 Ft-tól, a pontos ár felmérés után derül ki" });
  });
});
