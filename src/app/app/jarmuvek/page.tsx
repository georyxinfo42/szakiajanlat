import type { Metadata } from "next";
import { PageHeader } from "@/components/panels";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { InspectionBadge } from "@/components/inspection-badge";

export const metadata: Metadata = { title: "Járművek" };

export default async function VehiclesPage({ searchParams }: PageProps<"/app/jarmuvek">) {
  const user = await requireUser();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().toUpperCase() : "";
  const vehicles = await db.vehicle.findMany({
    where: { userId: user.id, ...(q ? { OR: [{ plate: { contains: q } }, { make: { contains: q } }] } : {}) },
    include: { customer: { select: { name: true } } },
    // soonest inspection first, vehicles without a date last
    orderBy: [{ inspectionExpiry: { sort: "asc", nulls: "last" } }, { plate: "asc" }],
  });

  return (
    <div className="space-y-4">
      <PageHeader title="Járművek" back={{ href: "/app/profil", label: "Továbbiak" }}>
        <Link href="/app/jarmuvek/uj" className="b t s mt-3">
          Új jármű
        </Link>
      </PageHeader>
      <form className="mt flex gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="Rendszám vagy gyártmány…" className="fi" aria-label="Keresés" />
        <button className="b p shrink-0">Keres</button>
      </form>
      {vehicles.length === 0 ? (
        <div className="card mt space-y-1 py-4">
          <p className="text-lg font-semibold">{q ? "Nincs találat." : "Itt lesznek a járművek."}</p>
          {!q && <p className="text-ink-500">A műszaki lejárta előtt 30 nappal szólunk.</p>}
        </div>
      ) : (
        <ul className="card mt-3">
          {vehicles.map((v) => (
            <li key={v.id}>
              <Link href={`/app/jarmuvek/${v.id}`} className="ln !block space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md border-2 border-ink-900 px-2 py-0.5 font-mono text-base font-bold tracking-wider">
                    {v.plate}
                  </span>
                  <InspectionBadge expiry={v.inspectionExpiry} />
                </div>
                <p className="text-sm text-ink-700">
                  {[v.make, v.model, v.year].filter(Boolean).join(" ") || "Ismeretlen típus"}
                  {v.customer && ` · ${v.customer.name}`}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
