import { statusLabel } from "@/lib/quote-number";

/** Status as shape + colour + word (PANEL-MINTA-2): half pill sent, corner late, dot accepted. */
const SHAPE: Record<string, string> = {
  DRAFT: "dr",
  SENT: "sent",
  OPENED: "sent",
  ACCEPTED: "ok",
  REJECTED: "no",
};

export function StatusBadge({ status, late, text }: { status: string; late?: boolean; text?: string }) {
  return <span className={`s shrink-0 ${late ? "late" : (SHAPE[status] ?? "dr")}`}>{text ?? statusLabel(status)}</span>;
}
