import type { Metadata } from "next";
import { Monogram, PageHeader } from "@/components/panels";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { totalsOf } from "@/lib/quotes";
import { formatDate, formatHuf } from "@/lib/format";
import { QUOTE_STATUSES, statusLabel } from "@/lib/quote-number";
import { StatusBadge } from "@/components/status-badge";
import { waitingNote } from "@/lib/status";
import { computeStats, periodStart, type StatsPeriod } from "@/lib/stats";

const PERIODS: { id: StatsPeriod; label: string }[] = [
  { id: "honap", label: "Ez a hónap" },
  { id: "ev", label: "Idén" },
  { id: "mind", label: "Összes" },
];

export const metadata: Metadata = { title: "Ajánlatok" };

export default async function QuotesPage({ searchParams }: PageProps<"/app/ajanlatok">) {
  const user = await requireUser();
  const sp = await searchParams;
  const status = typeof sp.allapot === "string" && (QUOTE_STATUSES as readonly string[]).includes(sp.allapot) ? sp.allapot : "";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";

  const quotes = await db.quote.findMany({
    where: {
      userId: user.id,
      ...(status ? { status } : {}),
      ...(q
        ? { OR: [{ number: { contains: q } }, { title: { contains: q } }, { customer: { name: { contains: q } } }] }
        : {}),
    },
    include: {
      customer: { select: { name: true } },
      items: { select: { quantity: true, materialUnitPrice: true, laborUnitPrice: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const filterHref = (s: string) => `/app/ajanlatok${s ? `?allapot=${s}` : ""}`;

  // the summary of a period, at the bottom of the list
  const period: StatsPeriod = PERIODS.some((p) => p.id === sp.idoszak) ? (sp.idoszak as StatsPeriod) : "honap";
  const forStats = await db.quote.findMany({
    where: { userId: user.id },
    select: {
      status: true,
      sentAt: true,
      createdAt: true,
      discountPercent: true,
      vatMode: true,
      vatRate: true,
      items: { select: { quantity: true, materialUnitPrice: true, laborUnitPrice: true } },
    },
  });
  const stats = computeStats(
    forStats.map((x) => ({ ...x, gross: totalsOf(x).gross })),
    periodStart(period),
  );
  const periodHref = (id: StatsPeriod) => {
    const p = new URLSearchParams();
    if (status) p.set("allapot", status);
    if (q) p.set("q", q);
    if (id !== "honap") p.set("idoszak", id);
    const s = p.toString();
    return `/app/ajanlatok${s ? `?${s}` : ""}#osszesito`;
  };

  return (
    <div className="space-y-5">
      <PageHeader color="nv" title="Ajánlatok" />
      <nav className="-mx-4 flex gap-4 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="Szűrés állapot szerint">
        {["", ...QUOTE_STATUSES].map((s) => (
          <Link
            key={s || "all"}
            href={filterHref(s)}
            aria-current={s === status ? "page" : undefined}
            className={`flex min-h-11 shrink-0 items-center border-b-2 font-semibold ${
              s === status ? "border-ink-900" : "border-transparent text-ink-500"
            }`}
          >
            {s ? statusLabel(s) : "Mind"}
          </Link>
        ))}
      </nav>
      <form className="flex gap-2" role="search">
        {status && <input type="hidden" name="allapot" value={status} />}
        <input name="q" defaultValue={q} placeholder="Szám, munka vagy ügyfél…" className="input" aria-label="Keresés" />
        <button className="btn-dark shrink-0">Keres</button>
      </form>

      {quotes.length === 0 ? (
        <p className="panel panel-pad text-lg">{q || status ? "Nincs találat." : "Itt lesznek az ajánlataid."}</p>
      ) : (
        <ul className="hover-list">
          {quotes.map((qq) => {
            const late = waitingNote(qq).late;
            return (
              <li key={qq.id}>
                <Link href={`/app/ajanlatok/${qq.id}`} className="hover-row flex items-center gap-3">
                  <Monogram name={qq.customer?.name ?? (qq.title || "?")} />
                  <span className="min-w-0 flex-1">
                    <b className="block truncate font-semibold">{qq.customer?.name ?? (qq.title || "Névtelen munka")}</b>
                    <span className="sm2 truncate">
                      {qq.number} · {qq.customer ? qq.title || "Névtelen munka" : formatDate(qq.createdAt)}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end">
                    <b className="font-bold whitespace-nowrap tabular-nums">{formatHuf(totalsOf(qq).gross)}</b>
                    <StatusBadge status={qq.status} late={late} text={late ? "Emlékeztess" : undefined} />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {forStats.length > 0 && (
        <section id="osszesito" aria-labelledby="period-h" className="scroll-mt-4 pt-4">
          <h2 id="period-h" className="lh">
            Összesítő
          </h2>
          <nav className="flex gap-4 px-1" aria-label="Időszak">
            {PERIODS.map((p) => (
              <Link
                key={p.id}
                href={periodHref(p.id)}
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
    </div>
  );
}
