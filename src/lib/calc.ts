/**
 * Quote calculations. All money is whole forints (Ft).
 * Rounding: each line's material and labor amounts are rounded to whole Ft (half away from zero),
 * then discount, then VAT are each rounded once on the totals.
 */

export type LineInput = {
  quantity: number;
  materialUnitPrice: number;
  laborUnitPrice: number;
};

export type LineTotals = { material: number; labor: number; total: number };

export type QuoteTotals = {
  materialTotal: number;
  laborTotal: number;
  /** net before discount */
  subtotal: number;
  discountPercent: number;
  discount: number;
  /** net after discount (VAT base) */
  net: number;
  vatRate: number;
  vat: number;
  gross: number;
};

/** Round half away from zero to whole forints; also fixes floating point noise (e.g. 2.675*100). */
export function roundHuf(n: number): number {
  const fixed = Number(n.toFixed(6));
  return Math.sign(fixed) * Math.round(Math.abs(fixed));
}

export function lineTotals(line: LineInput): LineTotals {
  const q = Number.isFinite(line.quantity) ? line.quantity : 0;
  const material = roundHuf(q * (line.materialUnitPrice || 0));
  const labor = roundHuf(q * (line.laborUnitPrice || 0));
  return { material, labor, total: material + labor };
}

export function clampPercent(p: number): number {
  if (!Number.isFinite(p)) return 0;
  return Math.min(100, Math.max(0, p));
}

/**
 * @param vatRate percentage, e.g. 27; 0 for "alanyi adómentes" (AAM)
 */
export function quoteTotals(lines: LineInput[], discountPercent: number, vatRate: number): QuoteTotals {
  let materialTotal = 0;
  let laborTotal = 0;
  for (const l of lines) {
    const t = lineTotals(l);
    materialTotal += t.material;
    laborTotal += t.labor;
  }
  const subtotal = materialTotal + laborTotal;
  const pct = clampPercent(discountPercent);
  const discount = roundHuf((subtotal * pct) / 100);
  const net = subtotal - discount;
  const rate = Math.max(0, vatRate || 0);
  const vat = roundHuf((net * rate) / 100);
  return {
    materialTotal,
    laborTotal,
    subtotal,
    discountPercent: pct,
    discount,
    net,
    vatRate: rate,
    vat,
    gross: net + vat,
  };
}

/** Label shown on the quote for the VAT line. */
export function vatLabel(vatMode: string, vatRate: number): string {
  if (vatMode === "AAM") return "Alanyi adómentes (ÁFA nem kerül felszámításra)";
  return `ÁFA (${String(vatRate).replace(".", ",")}%)`;
}
