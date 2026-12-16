import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { totalsOf } from "@/lib/quotes";
import { formatHuf } from "@/lib/format";
import { computeStats, periodStart, type StatsPeriod } from "@/lib/stats";
import { PageHeader } from "@/components/panels";

const PERIODS: { id: StatsPeriod; label: string }[] = [
  { id: "honap", label: "Ez a hónap" },
  { id: "ev", label: "Idén" },
  { id: "mind", label: "Összes" },
];

export const metadata: Metadata = { title: "Havi összesítő" };

export default async function SummaryPage({ searchParams }: PageProps<"/app/osszesito">) {
  const user = await requireUser();
  const sp = await searchParams;
  const period: StatsPeriod = PERIODS.some((p) => p.id === sp.idoszak) ? (sp.idoszak as StatsPeriod) : "honap";
  const quotes = await db.quote.findMany({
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
    quotes.map((x) => ({ ...x, gross: totalsOf(x).gross })),
    periodStart(period),
  );

  return (
    <>
      <PageHeader title="Havi összesítő" back={{ href: "/app/profil", label: "Továbbiak" }} />
      <nav className="mt flex gap-4 px-1" aria-label="Időszak">
        {PERIODS.map((p) => (
          <Link
            key={p.id}
            href={p.id === "honap" ? "/app/osszesito" : `/app/osszesito?idoszak=${p.id}`}
            aria-current={p.id === period ? "page" : undefined}
            className={`flex min-h-11 items-center border-b-2 font-semibold ${p.id === period ? "border-[#0b6b4b] text-[#0b6b4b]" : "border-transparent text-[#62666d]"}`}
          >
            {p.label}
          </Link>
        ))}
      </nav>
      <dl className="card mt-2">
        <div className="ln">
          <dt className="g">
            <b>Elküldve</b>
            <small>{stats.sent} ajánlat</small>
          </dt>
          <dd className="r">
            <b>{formatHuf(stats.sentValue)}</b>
          </dd>
        </div>
        <div className="ln">
          <dt className="g">
            <b>Elfogadva</b>
            <small>
              {stats.accepted} ajánlat
              {stats.acceptanceRate != null && `, ${stats.acceptanceRate}%`}
            </small>
          </dt>
          <dd className="r">
            <b className="ok">{formatHuf(stats.acceptedValue)}</b>
          </dd>
        </div>
      </dl>
    </>
  );
}
