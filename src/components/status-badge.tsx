import { statusLabel } from "@/lib/quote-number";

/** Status as a coloured word in the row. */
const TONE: Record<string, string> = { ACCEPTED: "ok", REJECTED: "bad" };

export function StatusBadge({ status, late, text }: { status: string; late?: boolean; text?: string }) {
  return (
    <small className={`shrink-0 font-semibold ${late ? "acc" : (TONE[status] ?? "")}`}>{text ?? statusLabel(status)}</small>
  );
}
