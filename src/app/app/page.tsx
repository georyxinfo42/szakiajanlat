import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkInspectionReminders } from "@/lib/notifications";
import { anonymizeOldLeads } from "@/lib/leads";
import { waitingNote } from "@/lib/status";
import { computeStats, periodStart, type StatsPeriod } from "@/lib/stats";
import { totalsOf } from "@/lib/quotes";
import { formatHuf } from "@/lib/format";
import { BottomAction } from "@/components/bottom-action";

const PERIODS: { id: StatsPeriod; label: string }[] = [
  { id: "honap", label: "Ez a hónap" },
  { id: "ev", label: "Idén" },
  { id: "mind", label: "Összes" },
];

export const metadata: Metadata = { title: "Főoldal" };

export default async function DashboardPage({ searchParams }: PageProps<"/app">) {
  const user = await requireUser();
  const sp = await searchParams;
  const period: StatsPeriod = PERIODS.some((p) => p.id === sp.idoszak) ? (sp.idoszak as StatsPeriod) : "honap";
  await checkInspectionReminders(user.id);
  await anonymizeOldLeads(user.id);
  const newLeads = await db.lead.count({ where: { userId: user.id, readAt: null } });
  const unread = await db.notification.findMany({
    where: { userId: user.id, readAt: null },
    orderBy: { createdAt: "desc" },
    take: 5,
  });
  const all = await db.quote.findMany({
    where: { userId: user.id },
    select: {
      id: true,
      number: true,
      title: true,
      status: true,
      sentAt: true,
      openedAt: true,
      reminderSentAt: true,
      createdAt: true,
      discountPercent: true,
      vatMode: true,
      vatRate: true,
      items: { select: { quantity: true, materialUnitPrice: true, laborUnitPrice: true } },
      customer: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  const withGross = all.map((q) => ({ ...q, gross: totalsOf(q).gross }));
  const stats = computeStats(withGross, periodStart(period));
  // oldest first: the ones waiting longest need a reminder first
  const waiting = withGross
    .filter((q) => q.status === "SENT" || q.status === "OPENED")
    .sort((a, b) => (a.sentAt ?? a.createdAt).getTime() - (b.sentAt ?? b.createdAt).getTime());
  const waitingSum = waiting.reduce((s, q) => s + q.gross, 0);
  const vehicleCount = await db.vehicle.count({ where: { userId: user.id } });
  const showVehicles = user.trade === "autoszerelo" || vehicleCount > 0;

  return (
    <div className="space-y-8">
      {(newLeads > 0 || unread.length > 0) && (
        <ul className="rows" aria-label="Új">
          {newLeads > 0 && (
            <li>
              <Link href="/app/erdeklodok" className="row font-semibold">
                <span>{newLeads} új érdeklődő</span>
                <span className="shrink-0 underline underline-offset-4">Megnézem</span>
              </Link>
            </li>
          )}
          {unread.map((n) => (
            <li key={n.id}>
              <a href={`/app/ertesitesek/${n.id}`} className="row">
                <span>{n.message}</span>
              </a>
            </li>
          ))}
        </ul>
      )}

      {all.length === 0 ? (
        <section className="space-y-2">
          <h1 className="text-2xl">Itt lesznek az ajánlataid.</h1>
        </section>
      ) : (
        <section aria-labelledby="wait-h">
          <h1 id="wait-h" className="text-[15px] font-normal tracking-normal text-ink-500 [font-stretch:100%]">
            Válaszra vár
          </h1>
          <p className="big mt-1 text-[38px]">{formatHuf(waitingSum)}</p>
          {waiting.length > 0 && (
            <ul className="rows mt-5">
              {waiting.map((q) => {
                const note = waitingNote(q);
                return (
                  <li key={q.id}>
                    <Link href={`/app/ajanlatok/${q.id}`} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 py-3">
                      <b className="truncate font-semibold">{q.customer?.name ?? (q.title || q.number)}</b>
                      <b className="font-semibold whitespace-nowrap">{formatHuf(q.gross)}</b>
                      <span className={`text-[15px] ${note.late ? "status-late" : "text-ink-500"}`}>{note.text}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {all.length > 0 && (
        <section aria-labelledby="period-h">
          <h2 id="period-h" className="sr-only">
            Időszak
          </h2>
          <nav className="flex gap-4" aria-label="Időszak">
            {PERIODS.map((p) => (
              <Link
                key={p.id}
                href={p.id === "honap" ? "/app" : `/app?idoszak=${p.id}`}
                aria-current={p.id === period ? "page" : undefined}
                className={`flex min-h-11 items-center border-b-2 font-semibold ${p.id === period ? "border-ink-900" : "border-transparent text-ink-500"}`}
              >
                {p.label}
              </Link>
            ))}
          </nav>
          <dl className="rows mt-2">
            <div className="row">
              <dt className="text-ink-500">Elküldve, {stats.sent} ajánlat</dt>
              <dd className="font-semibold whitespace-nowrap">{formatHuf(stats.sentValue)}</dd>
            </div>
            <div className="row">
              <dt className="text-ink-500">
                Elfogadva, {stats.accepted} ajánlat
                {stats.acceptanceRate != null && ` (${stats.acceptanceRate}%)`}
              </dt>
              <dd className="font-semibold whitespace-nowrap">{formatHuf(stats.acceptedValue)}</dd>
            </div>
          </dl>
        </section>
      )}

      <ul className="rows">
        <li>
          <Link href="/app/ajanlatok" className="row font-semibold">
            Összes ajánlat
          </Link>
        </li>
        <li>
          <Link href="/app/kalkulator" className="row font-semibold">
            Árkalkulátor
          </Link>
        </li>
        {showVehicles && (
          <li>
            <Link href="/app/jarmuvek" className="row font-semibold">
              Járművek és műszaki vizsgák
            </Link>
          </li>
        )}
      </ul>

      <BottomAction>
        <Link href="/app/ajanlatok/uj" className="btn-primary">
          Új ajánlat
        </Link>
      </BottomAction>
    </div>
  );
}
