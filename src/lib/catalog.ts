import "server-only";
import { db } from "./db";
import { DEFAULT_CATALOG, type DefaultItem } from "./catalog-defaults";

function defaultsOf(trade: string): DefaultItem[] {
  return DEFAULT_CATALOG[trade as keyof typeof DEFAULT_CATALOG] ?? [];
}

function toRow(userId: string, trade: string, d: DefaultItem) {
  return {
    userId,
    trade,
    name: d.name,
    unit: d.unit,
    materialPrice: d.material,
    laborPrice: d.labor,
    keywords: d.keywords.join(","),
    category: d.category,
  };
}

/** Copies the default catalog of a trade into the user's own price list (only if it is still empty). */
export async function seedCatalogForUser(userId: string, trade: string) {
  const defaults = defaultsOf(trade);
  if (!defaults.length) return 0;
  const existing = await db.catalogItem.count({ where: { userId, trade } });
  if (existing > 0) return 0;
  await db.catalogItem.createMany({
    data: defaults.map((d) => toRow(userId, trade, d)),
  });
  return defaults.length;
}

/**
 * "Alap tételek hozzáadása": adds the default items the user does not have yet (matched by name,
 * case-insensitive). Never changes an existing item's prices; it only fills in the group of old
 * items that have none.
 */
export async function addMissingDefaults(userId: string, trade: string) {
  const defaults = defaultsOf(trade);
  if (!defaults.length) return 0;
  const own = await db.catalogItem.findMany({
    where: { userId, trade },
    select: { id: true, name: true, category: true },
  });
  const byName = new Map(own.map((o) => [o.name.trim().toLowerCase(), o]));
  const missing = defaults.filter((d) => !byName.has(d.name.toLowerCase()));
  if (missing.length)
    await db.catalogItem.createMany({
      data: missing.map((d) => toRow(userId, trade, d)),
    });
  for (const d of defaults) {
    const o = byName.get(d.name.toLowerCase());
    if (o && !o.category)
      await db.catalogItem.updateMany({
        where: { id: o.id, userId },
        data: { category: d.category },
      });
  }
  return missing.length;
}
