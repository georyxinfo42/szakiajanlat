import type { Metadata } from "next";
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
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Ügyfelek</h1>
        <Link href="/app/ugyfelek/uj" className="btn-primary">
          + Új ügyfél
        </Link>
      </div>
      <form className="flex gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="Név, telefon vagy e-mail…" className="input" aria-label="Keresés" />
        <button className="btn-secondary shrink-0">Keres</button>
      </form>
      {customers.length === 0 ? (
        <div className="card py-8 text-center">
          <p className="text-lg font-semibold">{q ? "Nincs találat." : "Még nincs ügyfeled."}</p>
          {!q && (
            <p className="mt-1 text-ink-700">Add hozzá az első ügyfeledet, vagy hozz létre egyet ajánlatkészítés közben.</p>
          )}
        </div>
      ) : (
        <ul className="space-y-2">
          {customers.map((c) => (
            <li key={c.id}>
              <Link href={`/app/ugyfelek/${c.id}`} className="card flex items-center justify-between gap-3 hover:border-brand-500">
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
