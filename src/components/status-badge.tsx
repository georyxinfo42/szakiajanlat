import { statusLabel } from "@/lib/quote-number";

const STYLES: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  SENT: "bg-blue-50 text-blue-800",
  OPENED: "bg-violet-50 text-violet-800",
  ACCEPTED: "bg-green-100 text-green-800",
  REJECTED: "bg-red-100 text-red-800",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-block shrink-0 rounded-full px-3 py-1 text-sm font-semibold ${STYLES[status] ?? STYLES.DRAFT}`}>
      {statusLabel(status)}
    </span>
  );
}
