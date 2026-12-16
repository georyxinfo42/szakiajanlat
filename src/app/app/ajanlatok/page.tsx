import type { Metadata } from "next";
import { Icon, Monogram, PageHeader } from "@/components/panels";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { totalsOf } from "@/lib/quotes";
import { formatDate, formatHuf } from "@/lib/format";
import { QUOTE_STATUSES, statusLabel } from "@/lib/quote-number";
import { StatusBadge } from "@/components/status-badge";
import { waitingNote } from "@/lib/status";

export const metadata: Metadata = { title: "Összes ajánlat" };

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

  const filterHref = (s: string) => {
    const p = new URLSearchParams();
    if (s) p.set("allapot", s);
    if (q) p.set("q", q);
    const x = p.toString();
    return `/app/ajanlatok${x ? `?${x}` : ""}`;
  };

  return (
    <>
      <PageHeader title="Összes ajánlat" back={{ href: "/app", label: "Ajánlatok" }} />
      <form className="mt flex gap-2" role="search">
        {status && <input type="hidden" name="allapot" value={status} />}
        <input name="q" defaultValue={q} placeholder="Szám, munka vagy ügyfél…" className="fi" aria-label="Keresés" />
        <button className="b p shrink-0">Keres</button>
      </form>
      <nav className="-mx-4 mt-2 flex gap-4 overflow-x-auto px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="Szűrés állapot szerint">
        {["", ...QUOTE_STATUSES].map((s) => (
          <Link
            key={s || "all"}
            href={filterHref(s)}
            aria-current={s === status ? "page" : undefined}
            className={`flex min-h-11 shrink-0 items-center border-b-2 font-semibold ${
              s === status ? "border-[#0b6b4b] text-[#0b6b4b]" : "border-transparent text-[#62666d]"
            }`}
          >
            {s ? statusLabel(s) : "Mind"}
          </Link>
        ))}
      </nav>

      {quotes.length === 0 ? (
        <p className="card mt px-4 py-5 text-lg">{q || status ? "Nincs találat." : "Itt lesznek az ajánlataid."}</p>
      ) : (
        <section className="card mt">
          {quotes.map((qq) => {
            const late = waitingNote(qq).late;
            const name = qq.customer?.name ?? (qq.title || "Névtelen munka");
            return (
              <Link key={qq.id} href={`/app/ajanlatok/${qq.id}`} className="ln">
                <Monogram name={name} />
                <span className="g">
                  <b>{name}</b>
                  <small>
                    {qq.number} · {qq.customer ? qq.title || "Névtelen munka" : formatDate(qq.createdAt)}
                  </small>
                  <StatusBadge status={qq.status} late={late} text={late ? "Emlékeztess" : undefined} />
                </span>
                <span className="r">
                  <b>{formatHuf(totalsOf(qq).gross)}</b>
                </span>
                <Icon name="ch" className="ch" />
              </Link>
            );
          })}
        </section>
      )}
    </>
  );
}
