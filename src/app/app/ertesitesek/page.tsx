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
      <PageHeader title="Értesítések" back={{ href: "/app/profil", label: "Továbbiak" }} />
      <div className="mt flex justify-end">
        {unread > 0 && (
          <form action={markAllRead}>
            <SubmitButton className="b t" pendingText="…">
              Mind olvasott
            </SubmitButton>
          </form>
        )}
      </div>
      {items.length === 0 ? (
        <div className="card mt space-y-1 py-4">
          <p className="text-lg font-semibold">Itt látod, ha egy ügyfél megnyitja vagy elfogadja az ajánlatodat.</p>
        </div>
      ) : (
        <ul className="card mt-3">
          {items.map((n) => (
            <li key={n.id}>
              <a
                href={`/app/ertesitesek/${n.id}`}
                className="ln"
              >
                <span className="g">
                  <span className={`block ${n.readAt ? "text-[#62666d]" : "font-semibold"}`}>{n.message}</span>
                  <small>{formatDateTime(n.createdAt)}</small>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
