import { statusLabel } from "@/lib/quote-number";

/** Status as a coloured word in the row (no pill). */
const STYLES: Record<string, string> = {
  DRAFT: "text-ink-500",
  SENT: "text-ink-900",
  OPENED: "text-brand-700",
  ACCEPTED: "text-ok",
  REJECTED: "text-bad",
};

export function StatusBadge({ status }: { status: string }) {
  return <span className={`shrink-0 text-sm font-semibold ${STYLES[status] ?? STYLES.DRAFT}`}>{statusLabel(status)}</span>;
}
