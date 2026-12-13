import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkInspectionReminders } from "@/lib/notifications";
import { CarIcon } from "@/components/icons";
import { daysSince, needsReminder } from "@/lib/status";

export const metadata: Metadata = { title: "Főoldal" };

export default async function DashboardPage() {
  const user = await requireUser();
  await checkInspectionReminders(user.id);
  const unread = await db.notification.findMany({
    where: { userId: user.id, readAt: null },
    orderBy: { createdAt: "desc" },
    take: 5,
  });
  const waiting = await db.quote.findMany({
    where: { userId: user.id, status: { in: ["SENT", "OPENED"] } },
    include: { customer: { select: { name: true } } },
    orderBy: { sentAt: "asc" },
    take: 50,
  });
  const remind = waiting.filter((q) => needsReminder(q)).slice(0, 5);
  const vehicleCount = await db.vehicle.count({ where: { userId: user.id } });
  const showVehicles = user.trade === "autoszerelo" || vehicleCount > 0;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Szia, {user.name.split(" ")[0] || "Szaki"}!</h1>
      <Link href="/app/ajanlatok/uj" className="btn-primary w-full text-lg">
        + Új árajánlat
      </Link>
      {unread.length > 0 && (
        <section className="space-y-2" aria-label="Értesítések">
          {unread.map((n) => (
            <a key={n.id} href={`/app/ertesitesek/${n.id}`} className="card block border-amber-300 bg-amber-50 text-base">
              {n.message}
            </a>
          ))}
        </section>
      )}
      {remind.length > 0 && (
        <section className="space-y-2" aria-labelledby="remind-h">
          <h2 id="remind-h" className="text-lg font-semibold">
            Küldj emlékeztetőt
          </h2>
          {remind.map((q) => (
            <Link key={q.id} href={`/app/ajanlatok/${q.id}`} className="card flex items-center justify-between gap-3 hover:border-brand-500">
              <span className="min-w-0">
                <span className="block truncate font-semibold">{q.customer?.name ?? q.number}</span>
                <span className="block truncate text-sm text-ink-500">
                  {q.number} · {q.title || "Névtelen munka"}
                </span>
              </span>
              <span className="shrink-0 text-sm font-semibold text-amber-700">
                {daysSince(q.reminderSentAt ?? q.sentAt ?? q.createdAt)} napja
              </span>
            </Link>
          ))}
        </section>
      )}
      {showVehicles && (
        <Link href="/app/jarmuvek" className="btn-secondary w-full">
          <CarIcon /> Járművek és műszaki vizsgák
        </Link>
      )}
    </div>
  );
}
