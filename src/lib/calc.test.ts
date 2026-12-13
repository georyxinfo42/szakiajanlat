import { describe, it, expect } from "vitest";
import { lineTotals, quoteTotals, roundHuf, vatLabel } from "./calc";

describe("roundHuf", () => {
  it("rounds half away from zero", () => {
    expect(roundHuf(0.5)).toBe(1);
    expect(roundHuf(1.4999)).toBe(1);
    expect(roundHuf(-0.5)).toBe(-1);
    expect(roundHuf(2.5)).toBe(3);
  });
  it("is robust to floating point noise", () => {
    // 1.005 * 1000 = 1004.9999999999999 in floating point
    expect(roundHuf(1.005 * 1000)).toBe(1005);
  });
});

describe("lineTotals", () => {
  it("multiplies quantity by material and labor separately", () => {
    expect(lineTotals({ quantity: 12.5, materialUnitPrice: 1200, laborUnitPrice: 9500 })).toEqual({
      material: 15000,
      labor: 118750,
      total: 133750,
    });
  });
  it("rounds each part to whole forints", () => {
    expect(lineTotals({ quantity: 0.333, materialUnitPrice: 1000, laborUnitPrice: 1000 })).toEqual({
      material: 333,
      labor: 333,
      total: 666,
    });
  });
  it("treats NaN quantity as 0", () => {
    expect(lineTotals({ quantity: NaN, materialUnitPrice: 100, laborUnitPrice: 100 }).total).toBe(0);
  });
});

describe("quoteTotals", () => {
  const lines = [
    { quantity: 20, materialUnitPrice: 0, laborUnitPrice: 9500 }, // 190 000
    { quantity: 20, materialUnitPrice: 1200, laborUnitPrice: 2500 }, // 24 000 + 50 000
  ];

  it("computes 27% VAT", () => {
    const t = quoteTotals(lines, 0, 27);
    expect(t.materialTotal).toBe(24000);
    expect(t.laborTotal).toBe(240000);
    expect(t.subtotal).toBe(264000);
    expect(t.vat).toBe(71280);
    expect(t.gross).toBe(335280);
  });

  it("applies no VAT for AAM (rate 0)", () => {
    const t = quoteTotals(lines, 0, 0);
    expect(t.vat).toBe(0);
    expect(t.gross).toBe(264000);
  });

  it("applies discount before VAT", () => {
    const t = quoteTotals(lines, 10, 27);
    expect(t.discount).toBe(26400);
    expect(t.net).toBe(237600);
    expect(t.vat).toBe(64152);
    expect(t.gross).toBe(301752);
  });

  it("rounds discount and VAT to whole forints", () => {
    const t = quoteTotals([{ quantity: 1, materialUnitPrice: 0, laborUnitPrice: 999 }], 3.5, 27);
    // 999 * 3.5% = 34.965 -> 35; net 964; vat 260.28 -> 260
    expect(t.discount).toBe(35);
    expect(t.net).toBe(964);
    expect(t.vat).toBe(260);
    expect(t.gross).toBe(1224);
  });

  it("clamps discount to 0..100", () => {
    expect(quoteTotals(lines, 150, 27).net).toBe(0);
    expect(quoteTotals(lines, -5, 27).discount).toBe(0);
  });

  it("supports a custom VAT rate (e.g. 5%)", () => {
    const t = quoteTotals([{ quantity: 1, materialUnitPrice: 0, laborUnitPrice: 10000 }], 0, 5);
    expect(t.vat).toBe(500);
    expect(t.gross).toBe(10500);
  });

  it("returns zeros for an empty quote", () => {
    expect(quoteTotals([], 0, 27).gross).toBe(0);
  });
});

describe("vatLabel", () => {
  it("labels AAM and percentage modes", () => {
    expect(vatLabel("AAM", 0)).toContain("Alanyi adómentes");
    expect(vatLabel("AFA27", 27)).toBe("ÁFA (27%)");
    expect(vatLabel("OTHER", 5.5)).toBe("ÁFA (5,5%)");
  });
});

describe("quoteTotals – more cases", () => {
  it("rounds fractional quantities per line, half away from zero", () => {
    // 2.5 * 333 = 832.5 -> 833
    expect(lineTotals({ quantity: 2.5, materialUnitPrice: 0, laborUnitPrice: 333 }).labor).toBe(833);
    // 0.1 * 3 = 0.30000000000000004 -> 0
    expect(lineTotals({ quantity: 0.1, materialUnitPrice: 3, laborUnitPrice: 0 }).material).toBe(0);
  });

  it("100% discount gives zero net, VAT and gross", () => {
    const t = quoteTotals([{ quantity: 3, materialUnitPrice: 1000, laborUnitPrice: 2000 }], 100, 27);
    expect(t).toMatchObject({ subtotal: 9000, discount: 9000, net: 0, vat: 0, gross: 0 });
  });

  it("realistic bathroom quote (AAM)", () => {
    const lines = [
      { quantity: 32, materialUnitPrice: 0, laborUnitPrice: 3500 }, // bontás
      { quantity: 9, materialUnitPrice: 2200, laborUnitPrice: 3000 }, // vízszigetelés
      { quantity: 6, materialUnitPrice: 0, laborUnitPrice: 9500 }, // padló
      { quantity: 26, materialUnitPrice: 0, laborUnitPrice: 10500 }, // csempézés
      { quantity: 32, materialUnitPrice: 600, laborUnitPrice: 1500 }, // fugázás
      { quantity: 12, materialUnitPrice: 900, laborUnitPrice: 1500 }, // élvédő
    ];
    const t = quoteTotals(lines, 0, 0);
    expect(t.materialTotal).toBe(9 * 2200 + 32 * 600 + 12 * 900);
    expect(t.laborTotal).toBe(32 * 3500 + 9 * 3000 + 6 * 9500 + 26 * 10500 + 32 * 1500 + 12 * 1500);
    expect(t.vat).toBe(0);
    expect(t.gross).toBe(t.net);
  });

  it("invariants hold for random quotes", () => {
    let seed = 42;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
    for (let n = 0; n < 500; n++) {
      const lines = Array.from({ length: 1 + Math.floor(rnd() * 6) }, () => ({
        quantity: Math.round(rnd() * 5000) / 100,
        materialUnitPrice: Math.floor(rnd() * 50000),
        laborUnitPrice: Math.floor(rnd() * 50000),
      }));
      const pct = Math.round(rnd() * 3000) / 100;
      const rate = [0, 5, 18, 27][Math.floor(rnd() * 4)];
      const t = quoteTotals(lines, pct, rate);
      for (const v of [t.materialTotal, t.laborTotal, t.discount, t.net, t.vat, t.gross]) {
        expect(Number.isInteger(v)).toBe(true);
        expect(v).toBeGreaterThanOrEqual(0);
      }
      expect(t.subtotal).toBe(t.materialTotal + t.laborTotal);
      expect(t.net).toBe(t.subtotal - t.discount);
      expect(t.gross).toBe(t.net + t.vat);
      expect(Math.abs(t.vat - (t.net * rate) / 100)).toBeLessThanOrEqual(0.5);
    }
  });
});
