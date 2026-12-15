import type { Metadata } from "next";
import { PageHeader } from "@/components/panels";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { ConfirmForm, SubmitButton } from "@/components/ui";
import { InspectionBadge } from "@/components/inspection-badge";
import { inspectionStatus } from "@/lib/vehicles";
import { formatDate, formatQty, toDateInput } from "@/lib/format";
import { VehicleForm } from "../vehicle-form";
import { deleteVehicle } from "../actions";
import { ReminderButton } from "./reminder-button";

export const metadata: Metadata = { title: "Jármű" };

export default async function VehiclePage({ params }: PageProps<"/app/jarmuvek/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const v = await db.vehicle.findFirst({
    where: { id, userId: user.id },
    include: { customer: true, quotes: { orderBy: { createdAt: "desc" }, take: 20 } },
  });
  if (!v) notFound();
  const customers = await db.customer.findMany({
    where: { userId: user.id },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
  const status = inspectionStatus(v.inspectionExpiry);

  return (
    <div className="space-y-5">
      <PageHeader
        color="gy"
        title={<span className="inline-block rounded-lg border-[3px] border-ink-900 bg-white px-3 py-1 font-mono text-[28px] font-bold tracking-wider md:text-[34px]">{v.plate}</span>}
        back={{ href: "/app/jarmuvek", label: "Járművek" }}
      >
        <div className="mt-2">
          <InspectionBadge expiry={v.inspectionExpiry} />
        </div>
      </PageHeader>
      <p className="text-base text-ink-700">
        {[v.make, v.model, v.year].filter(Boolean).join(" ")}
        {v.odometerKm != null && ` · ${formatQty(v.odometerKm)} km`}
        {v.customer && (
          <>
            {" · "}
            <Link href={`/app/ugyfelek/${v.customer.id}`} className="font-semibold underline underline-offset-4">
              {v.customer.name}
            </Link>
          </>
        )}
      </p>

      {(status === "due" || status === "expired") && v.customer && (
        <div className="panel-pad space-y-3 rounded-[24px] bg-brand-600">
          <p className="text-base font-semibold">
            A műszaki vizsga {formatDate(v.inspectionExpiry)} napon {status === "expired" ? "lejárt" : "lejár"}.
          </p>
          <ReminderButton vehicleId={v.id} />
        </div>
      )}

      <Link href={`/app/ajanlatok/uj?jarmu=${v.id}${v.customerId ? `&ugyfel=${v.customerId}` : ""}`} className="btn-primary w-full">
        Ajánlat erre az autóra
      </Link>

      {v.quotes.length > 0 && (
        <section className="space-y-2">
          <h2 className="section-title">Korábbi ajánlatok</h2>
          <ul className="hover-list">
            {v.quotes.map((q) => (
              <li key={q.id}>
                <Link href={`/app/ajanlatok/${q.id}`} className="hover-row flex min-h-14 items-center justify-between gap-3">
                  <span className="font-semibold">{q.number}</span>
                  <span className="text-ink-500">{q.title || formatDate(q.createdAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-2">
        <h2 className="section-title">Adatok</h2>
        <VehicleForm
          customers={customers}
          vehicle={{
            id: v.id,
            plate: v.plate,
            make: v.make,
            model: v.model,
            year: v.year,
            odometerKm: v.odometerKm,
            inspectionExpiry: toDateInput(v.inspectionExpiry),
            customerId: v.customerId,
          }}
        />
      </section>
      <ConfirmForm action={deleteVehicle} message="Biztosan törlöd a járművet?">
        <input type="hidden" name="id" value={v.id} />
        <SubmitButton className="btn-danger w-full" pendingText="Törlés…">
          Jármű törlése
        </SubmitButton>
      </ConfirmForm>
    </div>
  );
}
