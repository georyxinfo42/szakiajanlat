import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { totalsOf } from "@/lib/quotes";
import { formatDate, formatHuf } from "@/lib/format";
import { QUOTE_STATUSES, statusLabel } from "@/lib/quote-number";
import { StatusBadge } from "@/components/status-badge";
import { waitingNote } from "@/lib/status";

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
        <h1 className="text-3xl">Ajánlatok</h1>
        <Link href="/app/ajanlatok/uj" className="btn-primary">
          Új ajánlat
        </Link>
      </div>
      <nav className="-mx-4 flex gap-4 overflow-x-auto px-4" aria-label="Szűrés állapot szerint">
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
        <button className="btn-secondary shrink-0">Keres</button>
      </form>

      {quotes.length === 0 ? (
        <p className="border-t border-line py-6 text-lg">{q || status ? "Nincs találat." : "Itt lesznek az ajánlataid."}</p>
      ) : (
        <ul className="rows">
          {quotes.map((qq) => {
            const late = waitingNote(qq).late;
            return (
              <li key={qq.id}>
                <Link href={`/app/ajanlatok/${qq.id}`} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 py-3">
                  <b className="truncate font-semibold">{qq.customer?.name ?? (qq.title || "Névtelen munka")}</b>
                  <b className="font-semibold whitespace-nowrap">{formatHuf(totalsOf(qq).gross)}</b>
                  <span className="truncate text-[15px] text-ink-500">
                    {qq.number} · {qq.customer ? qq.title || "Névtelen munka" : formatDate(qq.createdAt)}
                  </span>
                  <span className="text-right">
                    {late ? <span className="status-late text-sm">Emlékeztess</span> : <StatusBadge status={qq.status} />}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
