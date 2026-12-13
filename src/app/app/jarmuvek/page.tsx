import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { InspectionBadge } from "@/components/inspection-badge";
import { CarIcon } from "@/components/icons";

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
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Járművek</h1>
        <Link href="/app/jarmuvek/uj" className="btn-primary">
          + Új jármű
        </Link>
      </div>
      <form className="flex gap-2" role="search">
        <input name="q" defaultValue={q} placeholder="Rendszám vagy gyártmány…" className="input" aria-label="Keresés" />
        <button className="btn-secondary shrink-0">Keres</button>
      </form>
      {vehicles.length === 0 ? (
        <div className="card py-8 text-center">
          <CarIcon className="mx-auto h-10 w-10 text-ink-500" />
          <p className="mt-2 text-lg font-semibold">{q ? "Nincs találat." : "Még nincs jármű."}</p>
          {!q && <p className="text-ink-700">Add meg a műszaki vizsga lejáratát, és 30 nappal előtte szólunk.</p>}
        </div>
      ) : (
        <ul className="space-y-2">
          {vehicles.map((v) => (
            <li key={v.id}>
              <Link href={`/app/jarmuvek/${v.id}`} className="card block space-y-2 hover:border-brand-500">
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
