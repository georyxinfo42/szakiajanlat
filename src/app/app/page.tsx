import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkInspectionReminders } from "@/lib/notifications";
import { anonymizeOldLeads } from "@/lib/leads";
import { CarIcon } from "@/components/icons";
import { daysSince, needsReminder } from "@/lib/status";
import { computeStats, periodStart, type StatsPeriod } from "@/lib/stats";
import { totalsOf } from "@/lib/quotes";
import { formatHuf } from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";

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
  const waiting = await db.quote.findMany({
    where: { userId: user.id, status: { in: ["SENT", "OPENED"] } },
    include: { customer: { select: { name: true } } },
    orderBy: { sentAt: "asc" },
    take: 50,
  });
  const remind = waiting.filter((q) => needsReminder(q)).slice(0, 5);
  const all = await db.quote.findMany({
    where: { userId: user.id },
    select: {
      id: true,
      number: true,
      title: true,
      status: true,
      sentAt: true,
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
  const recent = withGross.slice(0, 5);
  const vehicleCount = await db.vehicle.count({ where: { userId: user.id } });
  const showVehicles = user.trade === "autoszerelo" || vehicleCount > 0;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Szia, {user.name.trim().split(/\s+/).at(-1) || "Szaki"}!</h1>
      <Link href="/app/ajanlatok/uj" className="btn-primary w-full text-lg">
        + Új árajánlat
      </Link>
      {newLeads > 0 && (
        <Link href="/app/erdeklodok" className="card flex items-center justify-between gap-3 border-brand-500 bg-brand-50">
          <span className="font-semibold">{newLeads} új érdeklődő vár visszahívásra</span>
          <span className="shrink-0 font-semibold text-brand-700">Megnézem</span>
        </Link>
      )}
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
      <section className="space-y-3" aria-labelledby="stats-h">
        <div className="flex items-center justify-between gap-2">
          <h2 id="stats-h" className="text-lg font-semibold">
            Számok
          </h2>
          <nav className="flex gap-1 rounded-xl bg-slate-100 p-1" aria-label="Időszak">
            {PERIODS.map((p) => (
              <Link
                key={p.id}
                href={p.id === "honap" ? "/app" : `/app?idoszak=${p.id}`}
                aria-current={p.id === period ? "page" : undefined}
                className={`flex min-h-10 items-center rounded-lg px-3 text-sm font-semibold ${p.id === period ? "bg-white shadow-sm" : "text-ink-700"}`}
              >
                {p.label}
              </Link>
            ))}
          </nav>
        </div>
        <dl className="grid grid-cols-2 gap-3">
          <Stat label="Elküldött ajánlat" value={String(stats.sent)} />
          <Stat label="Elfogadott" value={String(stats.accepted)} />
          <Stat
            label="Elfogadási arány"
            value={stats.acceptanceRate == null ? "Még nincs" : `${stats.acceptanceRate}%`}
            hint={stats.pending ? `${stats.pending} válaszra vár` : undefined}
          />
          <Stat label="Elfogadott érték" value={formatHuf(stats.acceptedValue)} accent />
          <div className="col-span-2">
            <Stat label="Összes kiküldött ajánlat értéke" value={formatHuf(stats.sentValue)} />
          </div>
        </dl>
      </section>

      {recent.length > 0 ? (
        <section className="space-y-2" aria-labelledby="recent-h">
          <div className="flex items-center justify-between">
            <h2 id="recent-h" className="text-lg font-semibold">
              Legutóbbi ajánlatok
            </h2>
            <Link href="/app/ajanlatok" className="-mr-2 inline-flex min-h-11 items-center rounded-lg px-2 text-base font-semibold text-brand-700 hover:bg-brand-50">
              Mind
            </Link>
          </div>
          <ul className="space-y-2">
            {recent.map((q) => (
              <li key={q.id}>
                <Link href={`/app/ajanlatok/${q.id}`} className="card flex items-center justify-between gap-3 hover:border-brand-500">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{q.customer?.name ?? (q.title || q.number)}</span>
                    <span className="block truncate text-sm text-ink-500">
                      {q.number} · {formatHuf(q.gross)}
                    </span>
                  </span>
                  <StatusBadge status={q.status} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section className="card space-y-2 text-center">
          <p className="text-lg font-semibold">Még nincs ajánlatod.</p>
          <p className="text-ink-700">Kezdd az elsővel: diktáld be a munkát, és pár perc alatt kész.</p>
        </section>
      )}

      <Link href="/app/kalkulator" className="card flex items-center justify-between gap-3 hover:border-brand-500">
        <span className="min-w-0">
          <span className="block font-semibold">Árkalkulátor</span>
          <span className="block text-sm text-ink-500">Saját link: az ügyfél ársávot lát, és visszahívást kér.</span>
        </span>
        <span className="shrink-0 font-semibold text-brand-700">Beállítás</span>
      </Link>

      {showVehicles && (
        <Link href="/app/jarmuvek" className="btn-secondary w-full">
          <CarIcon /> Járművek és műszaki vizsgák
        </Link>
      )}
    </div>
  );
}

function Stat({ label, value, hint, accent }: { label: string; value: string; hint?: string; accent?: boolean }) {
  return (
    <div className="card">
      <dt className="text-sm text-ink-500">{label}</dt>
      <dd className={`text-2xl font-bold tabular-nums ${accent ? "text-brand-700" : ""}`}>{value}</dd>
      {hint && <dd className="text-sm text-ink-500">{hint}</dd>}
    </div>
  );
}
