import { DEFAULT_CATALOG, defaultCategory } from "./catalog-defaults";
import type { TradeId } from "./trades";

export const OWN_GROUP = "Saját tételek";

type Groupable = { trade: string; name: string; category: string };

/**
 * Price-list items in groups, as on the price list and in the item picker: the given trade first,
 * then the default catalog's categories in their order, the tradesperson's own items last.
 */
export function groupCatalog<T extends Groupable>(items: T[], firstTrade: string): { trade: string; title: string; items: T[] }[] {
  const groups = new Map<string, { trade: string; title: string; items: T[] }>();
  for (const it of items) {
    const title = it.category || defaultCategory(it.trade, it.name) || OWN_GROUP;
    const key = `${it.trade}\u0000${title}`;
    if (!groups.has(key)) groups.set(key, { trade: it.trade, title, items: [] });
    groups.get(key)!.items.push(it);
  }
  const rank = (g: { trade: string; title: string }) => {
    const order = Array.from(new Set((DEFAULT_CATALOG[g.trade as TradeId] ?? []).map((d) => d.category)));
    const i = order.indexOf(g.title);
    return g.title === OWN_GROUP ? 1e6 : i === -1 ? 1e5 : i;
  };
  return [...groups.values()].sort(
    (a, b) =>
      Number(a.trade !== firstTrade) - Number(b.trade !== firstTrade) || a.trade.localeCompare(b.trade) || rank(a) - rank(b),
  );
}

/**
 * The category to store for a new item added in a price-list group. "" (no group, or the own group)
 * = "Saját tételek". Valid names: the trade's default groups and the groups the tradesperson already
 * has. null = not a valid group name.
 */
export function categoryForNewItem(group: string, trade: string, existing: string[]): string | null {
  const g = group.trim();
  if (!g || g === OWN_GROUP) return "";
  const known = new Set([...(DEFAULT_CATALOG[trade as TradeId] ?? []).map((d) => d.category), ...existing.filter(Boolean)]);
  return known.has(g) ? g : null;
}
