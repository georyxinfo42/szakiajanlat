/** 2026, 1 -> "2026/0001" */
export function formatQuoteNumber(year: number, seq: number): string {
  return `${year}/${String(seq).padStart(4, "0")}`;
}

export const QUOTE_STATUSES = ["DRAFT", "SENT", "OPENED", "ACCEPTED", "REJECTED"] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const STATUS_LABELS: Record<QuoteStatus, string> = {
  DRAFT: "Piszkozat",
  SENT: "Elküldve",
  OPENED: "Megnyitva",
  ACCEPTED: "Elfogadva",
  REJECTED: "Elutasítva",
};

export function statusLabel(s: string): string {
  return STATUS_LABELS[s as QuoteStatus] ?? s;
}
