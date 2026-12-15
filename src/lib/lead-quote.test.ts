import { describe, expect, it } from "vitest";
import { db } from "./db";
import { quoteFromLead } from "./lead-quote";
import { anonymizeOldLeads, phoneKey } from "./leads";
import { ensureCalculator, loadCalculatorItems } from "./calculator/setup";
import { loadPublicCalculator, serverEstimate } from "./calculator/public";
import { TEMPLATES } from "./calculator/templates";

const mkUser = (trade: string) =>
  db.user.create({
    data: { email: `lq${Date.now()}${Math.random()}@t.hu`, passwordHash: "x", name: "Kovács Béla", trade, trialEndsAt: new Date(Date.now() + 864e6) },
  });

async function mkLead(trade: "festo" | "autoszerelo", extra: Record<string, string> = {}, phone = "+36 30 123 4567") {
  const u = await mkUser(trade);
  const { calc } = await ensureCalculator(u, trade);
  const pc = (await loadPublicCalculator(calc.slug))!;
  const e = serverEstimate(pc, TEMPLATES[trade].defaults);
  const lead = await db.lead.create({
    data: {
      userId: u.id,
      calculatorId: calc.id,
      trade,
      answers: JSON.stringify({ values: TEMPLATES[trade].defaults, labels: [{ question: "Kérdés?", answer: "Válasz" }] }),
      bandMin: e.min,
      bandMax: e.max,
      draftItems: JSON.stringify(e.draft),
      name: "Minta Ügyfél",
      phone,
      city: "Szeged",
      extra: JSON.stringify(extra),
    },
  });
  return { u, calc, lead, e };
}

describe("quote from a lead", () => {
  it("phone numbers match regardless of format", () => {
    expect(phoneKey("+36 30 123 4567")).toBe(phoneKey("06301234567"));
    expect(phoneKey("06-30/123-4567")).toBe("301234567");
  });

  it("uses the current prices, finds the customer by phone, and makes one quote on a double click", async () => {
    const { u, calc, lead, e } = await mkLead("festo", {}, "06 30 123 4567");
    const existing = await db.customer.create({ data: { userId: u.id, name: "Régi ügyfél", phone: "+36301234567" } });
    // price raised after the lead came in: the quote uses the new price
    const skim = (await loadCalculatorItems(calc.id)).find((r) => r.key === "skim")!.item!;
    await db.catalogItem.update({ where: { id: skim.id }, data: { laborPrice: 9999 } });

    const [a, b] = await Promise.all([quoteFromLead(u, lead.id), quoteFromLead(u, lead.id)]);
    expect("quoteId" in a && "quoteId" in b && a.quoteId === b.quoteId).toBe(true);
    const again = await quoteFromLead(u, lead.id);
    expect(again).toEqual(a);
    expect(await db.quote.count({ where: { userId: u.id } })).toBe(1);

    const q = await db.quote.findFirstOrThrow({ where: { userId: u.id }, include: { items: true } });
    expect(q.status).toBe("DRAFT");
    expect(q.customerId).toBe(existing.id);
    expect(q.title).toBe("Lakásfestés");
    expect(q.items).toHaveLength(e.draft.length);
    expect(q.items.find((i) => i.name === skim.name)!.laborUnitPrice).toBe(9999);
    expect(q.notes).toContain("Kérdés? Válasz");
    const l = await db.lead.findUniqueOrThrow({ where: { id: lead.id } });
    expect(l).toMatchObject({ quoteId: q.id, status: "QUOTED" });
  });

  it("new customer, and for car mechanics a vehicle by plate", async () => {
    const { u, lead } = await mkLead("autoszerelo", { auto: "Opel Astra 2015", rendszam: "abc-123" });
    const res = await quoteFromLead(u, lead.id);
    expect("quoteId" in res).toBe(true);
    const q = await db.quote.findFirstOrThrow({ where: { userId: u.id }, include: { customer: true, vehicle: true } });
    expect(q.customer).toMatchObject({ name: "Minta Ügyfél", phone: "+36 30 123 4567", address: "Szeged" });
    expect(q.vehicle).toMatchObject({ plate: "ABC-123", make: "Opel Astra 2015", customerId: q.customerId });
  });

  it("only the owner's leads", async () => {
    const { lead } = await mkLead("festo");
    const other = await mkUser("festo");
    expect(await quoteFromLead(other, lead.id)).toEqual({ error: "Az érdeklődő nem található." });
  });

  it("erases personal data after 12 months, keeps the row", async () => {
    const { u, lead } = await mkLead("festo");
    const old = await db.lead.create({
      data: { ...lead, id: undefined, createdAt: new Date(Date.now() - 400 * 864e5), quoteId: null },
    });
    expect(await anonymizeOldLeads(u.id)).toBe(1);
    const gone = await db.lead.findUniqueOrThrow({ where: { id: old.id } });
    expect(gone).toMatchObject({ name: "Törölt érdeklődő", phone: "", city: "", email: "", message: "" });
    expect(gone.anonymizedAt).not.toBeNull();
    expect((await db.lead.findUniqueOrThrow({ where: { id: lead.id } })).name).toBe("Minta Ügyfél");
    expect(await quoteFromLead(u, old.id)).toEqual({ error: "Ennek az érdeklődőnek az adatait már töröltük." });
  });
});
