import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { BackLink } from "@/components/back-link";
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
      <BackLink href="/app/jarmuvek" label="Járművek" />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="rounded-md border-2 border-ink-900 bg-white px-3 py-1 font-mono text-2xl font-bold tracking-wider">
          {v.plate}
        </h1>
        <InspectionBadge expiry={v.inspectionExpiry} />
      </div>
      <p className="text-base text-ink-700">
        {[v.make, v.model, v.year].filter(Boolean).join(" ")}
        {v.odometerKm != null && ` · ${formatQty(v.odometerKm)} km`}
        {v.customer && (
          <>
            {" · "}
            <Link href={`/app/ugyfelek/${v.customer.id}`} className="font-semibold underline">
              {v.customer.name}
            </Link>
          </>
        )}
      </p>

      {(status === "due" || status === "expired") && v.customer && (
        <div className="card space-y-3 border-amber-300 bg-amber-50">
          <p className="text-base font-semibold text-amber-900">
            A műszaki vizsga {formatDate(v.inspectionExpiry)} napon {status === "expired" ? "lejárt" : "lejár"}.
          </p>
          <ReminderButton vehicleId={v.id} />
        </div>
      )}

      <Link href={`/app/ajanlatok/uj?jarmu=${v.id}${v.customerId ? `&ugyfel=${v.customerId}` : ""}`} className="btn-primary w-full">
        + Ajánlat erre az autóra
      </Link>

      {v.quotes.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">Korábbi ajánlatok</h2>
          <ul className="space-y-2">
            {v.quotes.map((q) => (
              <li key={q.id}>
                <Link href={`/app/ajanlatok/${q.id}`} className="card flex justify-between hover:border-brand-500">
                  <span className="font-semibold">{q.number}</span>
                  <span className="text-ink-500">{q.title || formatDate(q.createdAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Adatok</h2>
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
