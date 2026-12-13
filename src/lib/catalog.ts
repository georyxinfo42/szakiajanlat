import "server-only";
import { db } from "./db";
import { DEFAULT_CATALOG } from "./catalog-defaults";

/** Copies the default catalog of a trade into the user's own price list (idempotent per trade). */
export async function seedCatalogForUser(userId: string, trade: string) {
  const defaults = DEFAULT_CATALOG[trade as keyof typeof DEFAULT_CATALOG];
  if (!defaults?.length) return 0;
  const existing = await db.catalogItem.count({ where: { userId, trade } });
  if (existing > 0) return 0;
  await db.catalogItem.createMany({
    data: defaults.map((d) => ({
      userId,
      trade,
      name: d.name,
      unit: d.unit,
      materialPrice: d.material,
      laborPrice: d.labor,
      keywords: d.keywords.join(","),
    })),
  });
  return defaults.length;
}
