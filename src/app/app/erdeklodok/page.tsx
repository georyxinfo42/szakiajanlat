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
        <h1 className="text-3xl">Érdeklődők</h1>
        <Link href="/app/kalkulator" className="btn-ghost">
          Kalkulátor
        </Link>
      </div>
      <p className="text-ink-500">12 hónap után a személyes adataik törlődnek.</p>
      {leads.length === 0 ? (
        <div className="space-y-3 border-t border-line py-6">
          <p className="text-lg font-semibold">Itt lesznek, akik a kalkulátorodban visszahívást kérnek.</p>
          <Link href="/app/kalkulator" className="btn-primary">
            Kalkulátor beállítása
          </Link>
        </div>
      ) : (
        <ul className="rows">
          {leads.map((l) => (
            <li key={l.id}>
              <Link
                href={`/app/erdeklodok/${l.id}`}
                className="flex items-center justify-between gap-3 py-3 hover:bg-field"
              >
                <span className="min-w-0">
                  <span className="block truncate text-base font-semibold">{l.name}</span>
                  <span className="block truncate text-sm text-ink-500">
                    {[l.city, tradeLabel(l.trade), formatDateTime(l.createdAt)].filter(Boolean).join(" · ")}
                  </span>
                  <span className="block truncate text-sm text-ink-700">{bandDisplay(l.bandMin, l.bandMax).text}</span>
                </span>
                <span className={`shrink-0 text-sm font-semibold ${l.readAt ? "text-ink-500" : "text-brand-700"}`}>
                  {l.readAt ? (LEAD_STATUS_LABELS[l.status as LeadStatus] ?? l.status) : "Új"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
