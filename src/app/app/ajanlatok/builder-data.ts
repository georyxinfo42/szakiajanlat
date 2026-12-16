import "server-only";
import { db } from "@/lib/db";
import { groupCatalog } from "@/lib/catalog-groups";
import { tradeLabel } from "@/lib/trades";

/** Everything the quote builder needs to offer, scoped to one user. */
export async function loadBuilderOptions(userId: string, trade: string) {
  const [catalog, customers, vehicles] = await Promise.all([
    db.catalogItem.findMany({
      where: { userId, active: true },
      select: { id: true, name: true, unit: true, materialPrice: true, laborPrice: true, trade: true, category: true },
      orderBy: [{ trade: "asc" }, { name: "asc" }],
    }),
    db.customer.findMany({ where: { userId }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    db.vehicle.findMany({
      where: { userId },
      select: { id: true, plate: true, make: true, model: true, customerId: true, odometerKm: true },
      orderBy: { plate: "asc" },
    }),
  ]);
  // the picker's groups: own trade first, in the price list's order
  const groups = groupCatalog(catalog, trade);
  const manyTrades = new Set(groups.map((g) => g.trade)).size > 1;
  return {
    catalog: groups.flatMap((g) =>
      g.items.map((c) => ({
        id: c.id,
        name: c.name,
        unit: c.unit,
        materialPrice: c.materialPrice,
        laborPrice: c.laborPrice,
        trade: c.trade,
        group: manyTrades ? `${tradeLabel(g.trade)}: ${g.title}` : g.title,
        category: g.title,
      })),
    ),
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
