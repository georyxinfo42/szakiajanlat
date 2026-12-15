import { daysUntil, inspectionStatus } from "@/lib/vehicles";
import { formatDate } from "@/lib/format";

export function InspectionBadge({ expiry }: { expiry: Date | null }) {
  const status = inspectionStatus(expiry);
  if (status === "none" || !expiry) return <span className="text-sm text-ink-500">Nincs vizsgadátum</span>;
  const d = daysUntil(expiry);
  const styles = { ok: "text-ok", due: "text-brand-700", expired: "text-bad" }[status];
  const text =
    status === "expired" ? `Lejárt: ${formatDate(expiry)}` : status === "due" ? `${d} nap múlva lejár` : `Műszaki: ${formatDate(expiry)}`;
  return <span className={`text-sm font-semibold ${styles}`}>{text}</span>;
}
