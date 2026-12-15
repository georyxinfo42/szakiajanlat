import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { tradeLabel } from "@/lib/trades";
import { bandDisplay } from "@/lib/calculator/band";
import { LEAD_STATUS_LABELS, type LeadStatus } from "@/lib/leads";

export const metadata: Metadata = { title: "Érdeklődők" };

export default async function LeadsPage() {
  const user = await requireUser();
  const leads = await db.lead.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  const unread = leads.filter((l) => !l.readAt).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Érdeklődők</h1>
        <Link href="/app/kalkulator" className="btn-secondary px-4">
          Kalkulátor
        </Link>
      </div>
      <p className="text-ink-700">
        {unread ? `${unread} új érdeklődőd van. ` : ""}Akik a kalkulátorodban visszahívást kértek. A 12 hónapnál régebbiek személyes
        adatait automatikusan töröljük.
      </p>
      {leads.length === 0 ? (
        <div className="card py-8 text-center">
          <p className="text-lg font-semibold">Még nincs érdeklődőd.</p>
          <p className="mt-1 text-ink-700">Kapcsold be a kalkulátort, és oszd meg a linkjét.</p>
          <Link href="/app/kalkulator" className="btn-primary mt-4">
            Kalkulátor beállítása
          </Link>
        </div>
      ) : (
        <ul className="space-y-2">
          {leads.map((l) => (
            <li key={l.id}>
              <Link
                href={`/app/erdeklodok/${l.id}`}
                className={`card flex items-center justify-between gap-3 hover:border-brand-500 ${l.readAt ? "" : "border-brand-500"}`}
              >
                <span className="min-w-0">
                  <span className="flex items-center gap-2">
                    {!l.readAt && <span className="rounded-full bg-brand-600 px-2 py-0.5 text-xs font-bold text-white">ÚJ</span>}
                    <span className="truncate text-base font-semibold">{l.name}</span>
                  </span>
                  <span className="block truncate text-sm text-ink-500">
                    {[l.city, tradeLabel(l.trade), formatDateTime(l.createdAt)].filter(Boolean).join(" · ")}
                  </span>
                  <span className="block truncate text-sm text-ink-700">{bandDisplay(l.bandMin, l.bandMax).text}</span>
                </span>
                <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-ink-700">
                  {LEAD_STATUS_LABELS[l.status as LeadStatus] ?? l.status}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
