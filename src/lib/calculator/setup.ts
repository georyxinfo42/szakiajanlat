import "server-only";
import { db } from "../db";
import { DEFAULT_CATALOG } from "../catalog-defaults";
import { isTradeId, type TradeId } from "../trades";
import { randomToken } from "../tokens";
import { subscriptionState } from "../subscription";
import { vatRateFor } from "../validation";
import { TEMPLATES } from "./templates";
import { calculatorHealth, type CalcItemRow } from "./health";

export { calculatorHealth };

/** Group of catalog items the calculator had to add (not in the default price list). */
export const CALCULATOR_CATEGORY = "Kalkulátor tételek";

/** "Kiss Burkolás Kft." -> "kiss-burkolas-kft" (ASCII, for the public link). */
export function slugBase(name: string): string {
  const ascii = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 30)
    .replace(/-+$/g, "");
  return ascii || "szaki";
}

/** Readable but unguessable: kiss-burkolas-kft-7f3k9q */
export function newSlug(name: string): string {
  const rnd = randomToken(8).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 6).padEnd(6, "x");
  return `${slugBase(name)}-${rnd}`;
}

/** Trades the user can have a calculator for: their own trade plus every trade in their price list. */
export async function calculatorTrades(userId: string, ownTrade: string): Promise<TradeId[]> {
  const rows = await db.catalogItem.findMany({ where: { userId }, select: { trade: true }, distinct: ["trade"] });
  const set = new Set<string>([ownTrade, ...rows.map((r) => r.trade)]);
  return [...set].filter(isTradeId);
}

/**
 * Links every template item to the user's own price list: by the stored link, else by exact name
 * (case-insensitive), else by adding the item with the template's starting price. Adding a sample
 * price takes back the price confirmation: a starting price is never shown to customers unapproved.
 * Returns the names of the items added to the price list.
 */
export async function pairCalculatorItems(userId: string, calculatorId: string, trade: TradeId): Promise<string[]> {
  const t = TEMPLATES[trade];
  const links = await db.calculatorItem.findMany({
    where: { calculatorId, calculator: { userId } },
    include: { catalogItem: { select: { id: true, active: true } } },
  });
  const own = await db.catalogItem.findMany({ where: { userId, trade, active: true }, select: { id: true, name: true } });
  const byName = new Map(own.map((o) => [o.name.trim().toLowerCase(), o.id]));
  const added: string[] = [];

  for (const [key, ref] of Object.entries(t.items)) {
    const link = links.find((l) => l.key === key);
    if (link?.catalogItem?.active) continue;
    const name = typeof ref === "string" ? ref : ref.add[0];
    let catalogItemId = byName.get(name.toLowerCase());
    if (!catalogItemId) {
      const d = DEFAULT_CATALOG[trade].find((i) => i.name === name);
      const created = await db.catalogItem.create({
        data: d
          ? {
              userId,
              trade,
              name: d.name,
              unit: d.unit,
              materialPrice: d.material,
              laborPrice: d.labor,
              keywords: d.keywords.join(","),
              category: d.category,
            }
          : typeof ref !== "string"
            ? {
                userId,
                trade,
                name: ref.add[0],
                unit: ref.add[1],
                materialPrice: ref.add[2],
                laborPrice: ref.add[3],
                category: CALCULATOR_CATEGORY,
              }
            : (() => {
                throw new Error(`calculator ${trade}.${key}: "${name}" is not in the default catalog`);
              })(),
      });
      catalogItemId = created.id;
      byName.set(name.toLowerCase(), created.id);
      added.push(name);
    }
    await db.calculatorItem.upsert({
      where: { calculatorId_key: { calculatorId, key } },
      create: { calculatorId, key, catalogItemId },
      update: { catalogItemId },
    });
  }
  if (added.length) await db.calculator.updateMany({ where: { id: calculatorId, userId }, data: { pricesConfirmedAt: null } });
  return added;
}

/** Creates the calculator of a trade (switched off, prices unconfirmed) and pairs its items. */
export async function ensureCalculator(user: { id: string; name: string; companyName: string }, trade: TradeId) {
  let calc = await db.calculator.findUnique({ where: { userId_trade: { userId: user.id, trade } } });
  for (let attempt = 0; !calc; attempt++) {
    try {
      calc = await db.calculator.create({
        data: { userId: user.id, trade, slug: newSlug(user.companyName || user.name) },
      });
    } catch (e) {
      // slug or (userId, trade) taken by a concurrent request: read again / new slug
      calc = await db.calculator.findUnique({ where: { userId_trade: { userId: user.id, trade } } });
      if (!calc && attempt >= 2) throw e;
    }
  }
  const added = await pairCalculatorItems(user.id, calc.id, trade);
  return { calc, added };
}

/** The calculator with its items' current prices from the price list. */
export async function loadCalculatorItems(calculatorId: string, trade?: TradeId): Promise<CalcItemRow[]> {
  const rows = await db.calculatorItem.findMany({
    where: { calculatorId },
    include: {
      catalogItem: { select: { id: true, name: true, unit: true, materialPrice: true, laborPrice: true, active: true, category: true } },
    },
  });
  const order = trade ? Object.keys(TEMPLATES[trade].items) : [];
  return rows
    .map((r) => ({ key: r.key, item: r.catalogItem }))
    .sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
}

/** Net unit price (material + labor) per template key. */
export function priceMap(items: CalcItemRow[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of items) if (r.item?.active) out[r.key] = r.item.materialPrice + r.item.laborPrice;
  return out;
}

/** The VAT rate customers see the band with (the tradesperson's own VAT setting). */
export function customerVatRate(u: { vatMode: string; vatRate: number }): number {
  return vatRateFor(u.vatMode, u.vatRate);
}

export type PublicReason = "OK" | "OFF" | "UNCONFIRMED" | "BROKEN" | "PLAN";

/** Can customers use it? (switched on, prices confirmed, nothing missing, PRO access) */
export function publicStatus(
  calc: { trade: string; enabled: boolean; pricesConfirmedAt: Date | null },
  items: CalcItemRow[],
  owner: Parameters<typeof subscriptionState>[0],
  now = new Date(),
): PublicReason {
  if (!isTradeId(calc.trade)) return "BROKEN";
  if (!subscriptionState(owner, now).canUseCalculator) return "PLAN";
  if (calculatorHealth(calc.trade, items).missing.length) return "BROKEN";
  if (!calc.pricesConfirmedAt) return "UNCONFIRMED";
  if (!calc.enabled) return "OFF";
  return "OK";
}
