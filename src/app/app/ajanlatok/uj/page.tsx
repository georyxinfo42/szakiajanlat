import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { BackLink } from "@/components/back-link";
import { toDateInput } from "@/lib/format";
import { QuoteBuilder } from "../quote-builder";
import { loadBuilderOptions } from "../builder-data";

export const metadata: Metadata = { title: "Új ajánlat" };

export default async function NewQuotePage({ searchParams }: PageProps<"/app/ajanlatok/uj">) {
  const user = await requireUser();
  const sp = await searchParams;
  const opts = await loadBuilderOptions(user.id, user.trade);
  const ugyfel = typeof sp.ugyfel === "string" && opts.customers.some((c) => c.id === sp.ugyfel) ? sp.ugyfel : "";
  const jarmu = typeof sp.jarmu === "string" ? opts.vehicles.find((v) => v.id === sp.jarmu) : undefined;
  const validUntil = new Date();
  validUntil.setDate(validUntil.getDate() + 30);

  return (
    <div className="space-y-4">
      <BackLink href="/app/ajanlatok" label="Ajánlatok" />
      <h1 className="text-2xl font-bold">Új árajánlat</h1>
      <QuoteBuilder
        initial={{
          id: null,
          title: "",
          customerId: ugyfel || jarmu?.customerId || "",
          vehicleId: jarmu?.id ?? "",
          odometerKm: jarmu?.odometerKm != null ? String(jarmu.odometerKm) : "",
          discountPercent: "0",
          validUntil: toDateInput(validUntil),
          notes: "",
          lines: [],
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
