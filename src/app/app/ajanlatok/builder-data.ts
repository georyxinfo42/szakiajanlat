import "server-only";
import { db } from "@/lib/db";

/** Everything the quote builder needs to offer, scoped to one user. */
export async function loadBuilderOptions(userId: string, trade: string) {
  const [catalog, customers, vehicles] = await Promise.all([
    db.catalogItem.findMany({
      where: { userId, active: true },
      select: { id: true, name: true, unit: true, materialPrice: true, laborPrice: true, trade: true },
      orderBy: [{ trade: "asc" }, { name: "asc" }],
    }),
    db.customer.findMany({ where: { userId }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    db.vehicle.findMany({
      where: { userId },
      select: { id: true, plate: true, make: true, model: true, customerId: true, odometerKm: true },
      orderBy: { plate: "asc" },
    }),
  ]);
  // own trade first in the picker
  catalog.sort((a, b) => (a.trade === trade ? 0 : 1) - (b.trade === trade ? 0 : 1));
  return {
    catalog,
    customers,
    vehicles: vehicles.map((v) => ({
      id: v.id,
      label: [v.plate, v.make, v.model].filter(Boolean).join(" "),
      customerId: v.customerId,
      odometerKm: v.odometerKm,
    })),
    showVehicle: trade === "autoszerelo" || vehicles.length > 0,
  };
}
