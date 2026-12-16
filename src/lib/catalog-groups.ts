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
