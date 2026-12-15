import type { Metadata } from "next";
import { PageHeader } from "@/components/panels";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { SubmitButton } from "@/components/ui";
import { markAllRead } from "./actions";

export const metadata: Metadata = { title: "Értesítések" };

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
      <PageHeader color="gy" title="Értesítések" />
      <div className="flex justify-end">
        {unread > 0 && (
          <form action={markAllRead}>
            <SubmitButton className="btn-secondary" pendingText="…">
              Mind olvasott
            </SubmitButton>
          </form>
        )}
      </div>
      {items.length === 0 ? (
        <div className="panel panel-pad space-y-1">
          <p className="text-lg font-semibold">Itt látod, ha egy ügyfél megnyitja vagy elfogadja az ajánlatodat.</p>
        </div>
      ) : (
        <ul className="hover-list">
          {items.map((n) => (
            <li key={n.id}>
              <a
                href={`/app/ertesitesek/${n.id}`}
                className="hover-row"
              >
                <span className="min-w-0">
                  <span className={`block text-base ${n.readAt ? "text-ink-500" : "font-semibold"}`}>{n.message}</span>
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
