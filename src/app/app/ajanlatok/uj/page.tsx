import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/panels";
import { toDateInput } from "@/lib/format";
import { QuoteBuilder } from "../quote-builder";
import { loadBuilderOptions } from "../builder-data";
import Link from "next/link";
import { subscriptionState } from "@/lib/subscription";

export const metadata: Metadata = { title: "Új ajánlat" };

export default async function NewQuotePage({
  searchParams,
}: PageProps<"/app/ajanlatok/uj">) {
  const user = await requireUser();
  const sp = await searchParams;
  if (!subscriptionState(user).canCreateQuotes) {
    return (
      <div className="space-y-4">
        <PageHeader color="or" trade={user.trade} title="Lejárt az előfizetésed" />
        <div className="space-y-3">
          <p>
            A régi ajánlataidat továbbra is elküldheted. Újhoz előfizetés kell.
          </p>
          <Link href="/app/elofizetes" className="pbtn o f">
            Előfizetek
          </Link>
        </div>
      </div>
    );
  }
  const opts = await loadBuilderOptions(user.id, user.trade);
  const ugyfel =
    typeof sp.ugyfel === "string" &&
    opts.customers.some((c) => c.id === sp.ugyfel)
      ? sp.ugyfel
      : "";
  const jarmu =
    typeof sp.jarmu === "string"
      ? opts.vehicles.find((v) => v.id === sp.jarmu)
      : undefined;
  const validUntil = new Date();
  validUntil.setDate(validUntil.getDate() + 30);

  return (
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
      backHref="/app"
      backLabel="Kezdőlap"
      eyebrow="Új árajánlat"
      trade={user.trade}
      startStep={sp.diktal === "1" ? 2 : 1}
      autoDictate={sp.diktal === "1"}
    />
  );
}
