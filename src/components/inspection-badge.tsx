import { daysUntil, inspectionStatus } from "@/lib/vehicles";
import { formatDate } from "@/lib/format";

export function InspectionBadge({ expiry }: { expiry: Date | null }) {
  const status = inspectionStatus(expiry);
  if (status === "none" || !expiry) return <span className="text-sm text-ink-500">Nincs vizsgadátum</span>;
  const d = daysUntil(expiry);
  const styles = {
    ok: "bg-green-50 text-green-800",
    due: "bg-amber-100 text-amber-900",
    expired: "bg-red-100 text-red-800",
  }[status];
  const text =
    status === "expired" ? `Lejárt: ${formatDate(expiry)}` : status === "due" ? `${d} nap múlva lejár` : `Műszaki: ${formatDate(expiry)}`;
  return <span className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${styles}`}>{text}</span>;
}
