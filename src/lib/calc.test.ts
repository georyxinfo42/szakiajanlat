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
