import type { Metadata } from "next";
import { PageHeader } from "@/components/panels";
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

  return (
    <div className="space-y-4">
      <PageHeader title="Érdeklődők" back={{ href: "/app", label: "Ajánlatok" }}>
        <Link href="/app/kalkulator" className="mt-1 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
          Kalkulátor
        </Link>
      </PageHeader>
      {leads.length > 0 && <p className="mt px-1 text-[#62666d]">12 hónap után a személyes adataik törlődnek.</p>}
      {leads.length === 0 ? (
        <div className="card mt space-y-4 py-4">
          <p className="text-lg font-semibold">Itt lesznek, akik a kalkulátorodban visszahívást kérnek.</p>
          <Link href="/app/kalkulator" className="b p">
            Kalkulátor beállítása
          </Link>
        </div>
      ) : (
        <ul className="card mt-3">
          {leads.map((l) => (
            <li key={l.id}>
              <Link
                href={`/app/erdeklodok/${l.id}`}
                className="ln"
              >
                <span className="g">
                  <b>{l.name}</b>
                  <small>
                    {[l.city, tradeLabel(l.trade), formatDateTime(l.createdAt)].filter(Boolean).join(" · ")}
                  </small>
                  <small className="!text-[#15171a]">{bandDisplay(l.bandMin, l.bandMax).text}</small>
                </span>
                <span className={`shrink-0 text-sm font-semibold ${l.readAt ? "text-[#62666d]" : "acc"}`}>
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
