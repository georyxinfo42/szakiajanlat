import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getOwnQuote } from "@/lib/quotes";
import { BackLink } from "@/components/back-link";
import { toDateInput } from "@/lib/format";
import { QuoteBuilder } from "../../quote-builder";
import { loadBuilderOptions } from "../../builder-data";

export const metadata: Metadata = { title: "Ajánlat szerkesztése" };

export default async function EditQuotePage({ params, searchParams }: PageProps<"/app/ajanlatok/[id]/szerkesztes">) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const q = await getOwnQuote(user.id, id);
  if (!q) notFound();
  const opts = await loadBuilderOptions(user.id, user.trade);
  // returning from "new customer" during editing
  const ugyfel = typeof sp.ugyfel === "string" && opts.customers.some((c) => c.id === sp.ugyfel) ? sp.ugyfel : null;

  return (
    <div className="space-y-4">
      <BackLink href={`/app/ajanlatok/${q.id}`} label={q.number} />
      <h1 className="text-2xl font-bold">Ajánlat szerkesztése</h1>
      {q.status === "ACCEPTED" && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-amber-900">
          Ezt az ajánlatot az ügyfél már elfogadta. Módosítás helyett érdemes másolatot készíteni.
        </p>
      )}
      <QuoteBuilder
        initial={{
          id: q.id,
          title: q.title,
          customerId: ugyfel ?? q.customerId ?? "",
          vehicleId: q.vehicleId ?? "",
          odometerKm: q.odometerKm != null ? String(q.odometerKm) : "",
          discountPercent: String(q.discountPercent).replace(".", ","),
          validUntil: toDateInput(q.validUntil),
          notes: q.notes,
          lines: q.items.map((it) => ({
            key: it.id,
            name: it.name,
            unit: it.unit,
            quantity: String(it.quantity).replace(".", ","),
            material: String(it.materialUnitPrice),
            labor: String(it.laborUnitPrice),
            catalogItemId: it.catalogItemId,
          })),
        }}
        catalog={opts.catalog}
        customers={opts.customers}
        vehicles={opts.vehicles}
        vat={{ mode: user.vatMode, rate: user.vatRate }}
        showVehicle={opts.showVehicle}
      />
    </div>
  );
}
