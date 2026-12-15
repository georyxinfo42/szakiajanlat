import type { Metadata } from "next";
import { PageHeader } from "@/components/panels";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { VehicleForm } from "../vehicle-form";

export const metadata: Metadata = { title: "Új jármű" };

export default async function NewVehiclePage({ searchParams }: PageProps<"/app/jarmuvek/uj">) {
  const user = await requireUser();
  const sp = await searchParams;
  const customers = await db.customer.findMany({
    where: { userId: user.id },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
  const ugyfel = typeof sp.ugyfel === "string" ? sp.ugyfel : undefined;
  return (
    <div className="space-y-4">
      <PageHeader color="gy" title="Új jármű" back={{ href: "/app/jarmuvek", label: "Járművek" }} />
      <VehicleForm customers={customers} defaultCustomerId={ugyfel} />
    </div>
  );
}
