import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { BackLink } from "@/components/back-link";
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
      <BackLink href="/app/jarmuvek" label="Járművek" />
      <h1 className="text-2xl font-bold">Új jármű</h1>
      <VehicleForm customers={customers} defaultCustomerId={ugyfel} />
    </div>
  );
}
