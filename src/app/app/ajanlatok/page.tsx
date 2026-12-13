import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { totalsOf } from "@/lib/quotes";
import { formatDate, formatHuf } from "@/lib/format";
import { QUOTE_STATUSES, statusLabel } from "@/lib/quote-number";
import { StatusBadge } from "@/components/status-badge";
import { DocIcon } from "@/components/icons";
import { needsReminder } from "@/lib/status";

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

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Ajánlatok</h1>
        <Link href="/app/ajanlatok/uj" className="btn-primary">
          + Új
        </Link>
      </div>
      <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" aria-label="Szűrés állapot szerint">
        {["", ...QUOTE_STATUSES].map((s) => (
          <Link
            key={s || "all"}
            href={filterHref(s)}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold ${
              s === status ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300 bg-white text-ink-700"
            }`}
          >
            {s ? statusLabel(s) : "Mind"}
          </Link>
        ))}
      </nav>
      <form className="flex gap-2" role="search">
        {status && <input type="hidden" name="allapot" value={status} />}
        <input name="q" defaultValue={q} placeholder="Szám, munka vagy ügyfél…" className="input" aria-label="Keresés" />
        <button className="btn-secondary shrink-0">Keres</button>
      </form>

      {quotes.length === 0 ? (
        <div className="card py-10 text-center">
          <DocIcon className="mx-auto h-10 w-10 text-ink-500" />
          <p className="mt-2 text-lg font-semibold">{q || status ? "Nincs találat." : "Még nincs ajánlatod."}</p>
          {!q && !status && (
            <Link href="/app/ajanlatok/uj" className="btn-primary mt-4">
              Első ajánlat elkészítése
            </Link>
          )}
        </div>
      ) : (
        <ul className="space-y-2">
          {quotes.map((qq) => (
            <li key={qq.id}>
              <Link href={`/app/ajanlatok/${qq.id}`} className="card block space-y-1 hover:border-brand-500">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base font-bold">{qq.number}</span>
                  <StatusBadge status={qq.status} />
                </div>
                <p className="truncate text-base">{qq.title || "Névtelen munka"}</p>
                {needsReminder(qq) && <p className="text-sm font-semibold text-amber-700">Válaszra vár – küldj emlékeztetőt!</p>}
                <div className="flex justify-between gap-2 text-sm text-ink-500">
                  <span className="truncate">
                    {qq.customer?.name ?? "Nincs ügyfél"} · {formatDate(qq.createdAt)}
                  </span>
                  <span className="shrink-0 font-semibold text-ink-900">{formatHuf(totalsOf(qq).gross)}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
