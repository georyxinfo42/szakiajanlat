import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { SubmitButton } from "@/components/ui";
import { BellIcon } from "@/components/icons";
import { markAllRead } from "./actions";

export const metadata: Metadata = { title: "Értesítések" };

const DOT: Record<string, string> = {
  QUOTE_ACCEPTED: "bg-green-600",
  QUOTE_REJECTED: "bg-red-600",
  QUOTE_OPENED: "bg-violet-600",
  INSPECTION_DUE: "bg-amber-500",
  QUOTE_REMINDER: "bg-blue-600",
  LEAD_NEW: "bg-brand-600",
  BILLING: "bg-slate-600",
};

export default async function NotificationsPage() {
  const user = await requireUser();
  const items = await db.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const unread = items.filter((n) => !n.readAt).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Értesítések</h1>
        {unread > 0 && (
          <form action={markAllRead}>
            <SubmitButton className="btn-secondary" pendingText="…">
              Mind olvasott
            </SubmitButton>
          </form>
        )}
      </div>
      {items.length === 0 ? (
        <div className="card py-10 text-center">
          <BellIcon className="mx-auto h-10 w-10 text-ink-500" />
          <p className="mt-2 text-lg font-semibold">Nincs értesítésed.</p>
          <p className="text-ink-700">Itt látod majd, ha egy ügyfél megnyitja vagy elfogadja az ajánlatodat.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {items.map((n) => (
            <li key={n.id}>
              <a
                href={`/app/ertesitesek/${n.id}`}
                className={`card flex gap-3 hover:border-brand-500 ${n.readAt ? "opacity-70" : "border-brand-100"}`}
              >
                <span className={`mt-2 h-2.5 w-2.5 shrink-0 rounded-full ${n.readAt ? "bg-slate-300" : (DOT[n.type] ?? "bg-brand-600")}`} />
                <span className="min-w-0">
                  <span className={`block text-base ${n.readAt ? "" : "font-semibold"}`}>{n.message}</span>
                  <span className="block text-sm text-ink-500">{formatDateTime(n.createdAt)}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
