import type { Metadata } from "next";
import { BackLink } from "@/components/back-link";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Ügyfelek" };

export default async function CustomersPage({ searchParams }: PageProps<"/app/ugyfelek">) {
  const user = await requireUser();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const customers = await db.customer.findMany({
    where: {
      userId: user.id,
      ...(q ? { OR: [{ name: { contains: q } }, { phone: { contains: q } }, { email: { contains: q } }] } : {}),
    },
    orderBy: { name: "asc" },
    include: { _count: { select: { quotes: true } } },
  });

  return (
    <div className="space-y-4">
      <div className="-mb-3"><BackLink href="/app" label="Kezdőlap" /></div>
      <div className="flex items-center justify-between gap-3">
        <h1 className="page-title">Ügyfelek</h1>
        <Link href="/app/ugyfelek/uj" className="btn-primary">
          Új ügyfél
        </Link>
      </div>
      <form className="flex gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="Név, telefon vagy e-mail…" className="input" aria-label="Keresés" />
        <button className="btn-secondary shrink-0">Keres</button>
      </form>
      {customers.length === 0 ? (
        <div className="panel panel-pad space-y-1">
          <p className="text-lg font-semibold">{q ? "Nincs találat." : "Itt lesznek az ügyfeleid."}</p>
          {!q && (
            <p className="text-ink-500">Ajánlatkészítés közben is felveheted.</p>
          )}
        </div>
      ) : (
        <ul className="hover-list">
          {customers.map((c) => (
            <li key={c.id}>
              <Link href={`/app/ugyfelek/${c.id}`} className="hover-row flex min-h-14 items-center justify-between gap-3">
                <span className="min-w-0">
                  <span className="block truncate text-base font-semibold">{c.name}</span>
                  <span className="block truncate text-sm text-ink-500">
                    {[c.phone, c.address].filter(Boolean).join(" · ") || "Nincs elérhetőség"}
                  </span>
                </span>
                <span className="shrink-0 text-sm text-ink-500">{c._count.quotes} ajánlat</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
