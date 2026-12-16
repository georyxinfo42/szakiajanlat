import type { Metadata } from "next";
import { Icon, Monogram, PageHeader } from "@/components/panels";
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
    <>
      <PageHeader title="Ügyfelek">
        <Link href="/app/ugyfelek/uj" className="b t s mt-3">
          Új ügyfél
        </Link>
      </PageHeader>
      <form className="mt flex gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="Név, telefon vagy e-mail…" className="fi" aria-label="Keresés" />
        <button className="b p shrink-0">Keres</button>
      </form>
      {customers.length === 0 ? (
        <div className="card mt space-y-1 py-4">
          <p className="text-lg font-semibold">{q ? "Nincs találat." : "Itt lesznek az ügyfeleid."}</p>
          {!q && (
            <p className="text-[#62666d]">Ajánlatkészítés közben is felveheted.</p>
          )}
        </div>
      ) : (
        <ul className="card mt">
          {customers.map((c) => (
            <li key={c.id}>
              <Link href={`/app/ugyfelek/${c.id}`} className="ln">
                <Monogram name={c.name} />
                <span className="g">
                  <b>{c.name}</b>
                  <small>{[c.phone, c.address].filter(Boolean).join(" · ") || "Nincs elérhetőség"}</small>
                  <small>{c._count.quotes} ajánlat</small>
                </span>
                <Icon name="ch" className="ch" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
