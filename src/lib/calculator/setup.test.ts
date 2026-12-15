import { describe, expect, it } from "vitest";
import { db } from "../db";
import { seedCatalogForUser } from "../catalog";
import { UNITS } from "../units";
import { TEMPLATES } from "./templates";
import {
  calculatorHealth,
  calculatorTrades,
  ensureCalculator,
  loadCalculatorItems,
  newSlug,
  pairCalculatorItems,
  priceMap,
  publicStatus,
  slugBase,
} from "./setup";

const DAY = 864e5;
const mkUser = (trade: string, extra: Record<string, unknown> = {}) =>
  db.user.create({
    data: {
      email: `calc${Date.now()}${Math.random()}@t.hu`,
      passwordHash: "x",
      name: "Kiss Péter",
      companyName: "Kiss Hűtés Kft.",
      trade,
      trialEndsAt: new Date(Date.now() + 10 * DAY),
      ...extra,
    },
  });

describe("calculator setup", () => {
  it("slugs are ASCII, readable and random", () => {
    expect(slugBase("Kiss Hűtés-Fűtés Kft.")).toBe("kiss-hutes-futes-kft");
    expect(slugBase("!!!")).toBe("szaki");
    expect(newSlug("Árvíztűrő Bt.")).toMatch(/^arvizturo-bt-[a-z0-9]{6}$/);
    expect(newSlug("x")).not.toBe(newSlug("x"));
  });

  it("template `add` items use valid units", () => {
    for (const t of Object.values(TEMPLATES))
      for (const ref of Object.values(t.items)) if (typeof ref !== "string") expect(UNITS as readonly string[]).toContain(ref.add[1]);
  });

  it("pairs by name with the user's own prices and adds only what is missing", async () => {
    const u = await mkUser("klimaszerelo");
    await seedCatalogForUser(u.id, "klimaszerelo");
    // own price for an existing item, and a missing one (deleted)
    await db.catalogItem.updateMany({ where: { userId: u.id, name: "Split klíma telepítése (3,5 kW)" }, data: { laborPrice: 77777, materialPrice: 0 } });
    await db.catalogItem.deleteMany({ where: { userId: u.id, name: "Falátfúrás" } });
    const before = await db.catalogItem.count({ where: { userId: u.id } });

    const { calc, added } = await ensureCalculator(u, "klimaszerelo");
    expect(calc.enabled).toBe(false);
    expect(calc.pricesConfirmedAt).toBeNull();
    expect(added).toContain("Falátfúrás");
    expect(added).toContain("Falátfúrás betonfalban");
    expect(added).not.toContain("Split klíma telepítése (3,5 kW)");
    expect(await db.catalogItem.count({ where: { userId: u.id } })).toBe(before + added.length);

    const rows = await loadCalculatorItems(calc.id);
    expect(rows).toHaveLength(Object.keys(TEMPLATES.klimaszerelo.items).length);
    expect(priceMap(rows).inst).toBe(77777);
    expect(calculatorHealth("klimaszerelo", rows).missing).toEqual([]);

    // running it again changes nothing
    const again = await ensureCalculator(u, "klimaszerelo");
    expect(again.calc.id).toBe(calc.id);
    expect(again.added).toEqual([]);
  });

  it("is public only when on, confirmed, complete and on a PRO-level plan; deleting an item stops it", async () => {
    const u = await mkUser("festo");
    const { calc } = await ensureCalculator(u, "festo");
    const rows = await loadCalculatorItems(calc.id);
    const now = new Date();
    expect(publicStatus(calc, rows, u, now)).toBe("UNCONFIRMED");
    expect(publicStatus({ ...calc, enabled: true }, rows, u, now)).toBe("UNCONFIRMED");
    expect(publicStatus({ ...calc, pricesConfirmedAt: now }, rows, u, now)).toBe("OFF");
    const on = { ...calc, enabled: true, pricesConfirmedAt: now };
    // beta is on by default: everyone counts as PRO
    expect(publicStatus(on, rows, u, now)).toBe("OK");

    // a paid BASIC plan (no beta) pauses it
    const { subscriptionState } = await import("../subscription");
    expect(subscriptionState({ ...u, subscriptionEndsAt: new Date(Date.now() + DAY), plan: "BASIC" }, now, false).canUseCalculator).toBe(false);

    const paint = rows.find((r) => r.key === "paint")!.item!;
    await db.catalogItem.delete({ where: { id: paint.id } });
    const after = await loadCalculatorItems(calc.id);
    expect(publicStatus(on, after, u, now)).toBe("BROKEN");
    expect(calculatorHealth("festo", after).missingNames).toEqual(["Festés (2 réteg, glettelés nélkül)"]);

    // re-adding with a starting price takes the confirmation back
    await db.calculator.update({ where: { id: calc.id }, data: { pricesConfirmedAt: now, enabled: true } });
    expect(await pairCalculatorItems(u.id, calc.id, "festo")).toEqual(["Festés (2 réteg, glettelés nélkül)"]);
    const fixed = await db.calculator.findUniqueOrThrow({ where: { id: calc.id } });
    expect(fixed.pricesConfirmedAt).toBeNull();
    expect(publicStatus(fixed, await loadCalculatorItems(calc.id), u, now)).toBe("UNCONFIRMED");
  });

  it("one calculator per trade; trades come from the price list", async () => {
    const u = await mkUser("burkolo");
    await seedCatalogForUser(u.id, "burkolo");
    await seedCatalogForUser(u.id, "festo");
    expect((await calculatorTrades(u.id, "burkolo")).sort()).toEqual(["burkolo", "festo"]);
    const a = await ensureCalculator(u, "burkolo");
    const b = await ensureCalculator(u, "festo");
    expect(a.calc.id).not.toBe(b.calc.id);
    expect(a.calc.slug).not.toBe(b.calc.slug);
    expect(await db.calculator.count({ where: { userId: u.id } })).toBe(2);
  });
});
