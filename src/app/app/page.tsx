import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkInspectionReminders } from "@/lib/notifications";
import { anonymizeOldLeads } from "@/lib/leads";
import { needsReminder, waitingNote } from "@/lib/status";
import { computeStats, periodStart, type StatsPeriod } from "@/lib/stats";
import { totalsOf } from "@/lib/quotes";
import { formatHuf } from "@/lib/format";
import { quoteReminderMessage } from "@/lib/messages";
import { customerLink, getBaseUrl } from "@/lib/url";
import { ReminderButton } from "./reminder-button";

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
      publicToken: true,
      discountPercent: true,
      vatMode: true,
      vatRate: true,
      items: { select: { quantity: true, materialUnitPrice: true, laborUnitPrice: true } },
      customer: { select: { name: true, phone: true, email: true } },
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
  // one split bar: sent, opened, and waiting long enough for a reminder
  const parts = [
    { label: "Elküldve", cls: "bg-white", sum: 0 },
    { label: "Megnyitva", cls: "bg-[#8a8a85]", sum: 0 },
    { label: "Régóta vár", cls: "bg-brand-600", sum: 0 },
  ];
  for (const q of waiting) parts[needsReminder(q) ? 2 : q.status === "OPENED" ? 1 : 0].sum += q.gross;
  const base = await getBaseUrl();
  const seller = user.companyName || user.name;
  const vehicleCount = await db.vehicle.count({ where: { userId: user.id } });
  const showVehicles = user.trade === "autoszerelo" || vehicleCount > 0;

  return (
    <div className="space-y-10">
      {all.length === 0 ? (
        <section className="panel-dark rounded-[20px] p-6 md:p-8">
          <h1 className="display text-[32px] md:text-[44px]">Itt lesznek az ajánlataid.</h1>
        </section>
      ) : (
        <section aria-labelledby="wait-h" className="space-y-3">
          <div className="panel-dark rounded-[20px] p-6 md:p-9">
            <h1 id="wait-h" className="text-[17px] font-semibold tracking-normal text-white/70 [font-stretch:100%]">
              Válaszra vár
            </h1>
            <p className="display mt-2 text-[46px] whitespace-nowrap tabular-nums sm:text-[64px] md:text-[80px]">{formatHuf(waitingSum)}</p>
            {waitingSum > 0 && (
              <>
                <div className="mt-6 flex h-3 gap-1 overflow-hidden rounded-full md:mt-8" aria-hidden="true">
                  {parts.map(
                    (p) => p.sum > 0 && <span key={p.label} className={`${p.cls} rounded-full`} style={{ flexGrow: p.sum, flexBasis: 0, minWidth: 8 }} />,
                  )}
                </div>
                <dl className="mt-4 flex flex-wrap gap-x-7 gap-y-2 text-[15px]">
                  {parts.map((p) => (
                    <div key={p.label} className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${p.cls}`} aria-hidden="true" />
                      <dt className="text-white/70">{p.label}</dt>
                      <dd className="font-semibold whitespace-nowrap">{formatHuf(p.sum)}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
          </div>
          {waiting.length > 0 && (
            <ul className="-mx-3">
              {waiting.map((q) => {
                const note = waitingNote(q);
                return (
                  <li key={q.id} className="flex flex-wrap items-center gap-x-3 rounded-2xl px-3 py-1 has-[button]:pb-3 sm:has-[button]:pb-1 transition-colors duration-150 md:hover:bg-field">
                    <Link href={`/app/ajanlatok/${q.id}`} className="grid min-w-0 flex-1 basis-full grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 py-3 sm:basis-0">
                      <b className="truncate text-[17px] font-semibold">{q.customer?.name ?? (q.title || q.number)}</b>
                      <b className="text-[17px] font-bold whitespace-nowrap">{formatHuf(q.gross)}</b>
                      <span className={`col-span-2 text-[15px] sm:col-span-1 ${note.late ? "status-late" : "text-ink-500"}`}>
                        {q.customer?.name && q.title ? `${q.title}, ` : ""}
                        {note.text}
                      </span>
                    </Link>
                    {note.late && (
                      <ReminderButton
                        quoteId={q.id}
                        message={quoteReminderMessage({
                          customerName: q.customer?.name,
                          number: q.number,
                          link: customerLink(base, q.publicToken),
                          seller,
                        })}
                        subject={`Emlékeztető: árajánlat ${q.number}`}
                        phone={q.customer?.phone ?? ""}
                        email={q.customer?.email ?? ""}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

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

    </div>
  );
}
