const NBSP = " ";

/** Groups thousands with a non-breaking space: 1234567 -> "1 234 567". */
export function groupThousands(n: number): string {
  const sign = n < 0 ? "-" : "";
  const s = String(Math.abs(Math.round(n)));
  return sign + s.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
}

/** 1234567 -> "1 234 567 Ft" (Hungarian format, whole forints). */
export function formatHuf(n: number): string {
  return `${groupThousands(n)}${NBSP}Ft`;
}

/** Date -> "2026.03.05." */
export function formatDate(d: Date | string | null | undefined): string {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return "";
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${y}.${m}.${day}.`;
}

/** Date -> "2026.03.05. 14:07" */
export function formatDateTime(d: Date | string | null | undefined): string {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${formatDate(date)} ${hh}:${mm}`;
}

/** Quantity: up to 2 decimals, Hungarian decimal comma: 12.5 -> "12,5". */
export function formatQty(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  const [int, dec] = String(Math.abs(rounded)).split(".");
  const grouped = (rounded < 0 ? "-" : "") + int.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return dec ? `${grouped},${dec}` : grouped;
}

/** Parses "12,5" / "12.5" / "1 200" into a number; NaN when invalid. */
export function parseHuNumber(s: string): number {
  const cleaned = s.replace(/[\s ]/g, "").replace(",", ".");
  if (cleaned === "") return NaN;
  return Number(cleaned);
}

/** "2026-03-05" for <input type=date>. */
export function toDateInput(d: Date | null | undefined): string {
  if (!d) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** "2026-03-05" (from <input type=date>) -> local noon date (avoids timezone off-by-one). */
export function parseDateInput(v: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(`${v}T12:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}
