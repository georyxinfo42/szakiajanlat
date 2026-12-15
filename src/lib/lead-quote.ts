import "server-only";
import { db } from "./db";
import { createQuote } from "./quotes";
import { vatRateFor } from "./validation";
import { normalizePlate } from "./vehicles";
import { isTradeId } from "./trades";
import { TEMPLATES } from "./calculator/templates";
import { bandDisplay } from "./calculator/band";
import { parseDraftItems, parseJsonObject, phoneKey } from "./leads";

type Owner = { id: string; vatMode: string; vatRate: number };

/** The user's customer with the same phone number, or a new one from the lead. */
async function customerFor(userId: string, lead: { name: string; phone: string; email: string; city: string }) {
  const key = phoneKey(lead.phone);
  if (key.length >= 7) {
    const candidates = await db.customer.findMany({
      where: { userId, phone: { contains: key.slice(-4) } },
      select: { id: true, phone: true },
    });
    const same = candidates.find((c) => phoneKey(c.phone) === key);
    if (same) return same.id;
  }
  const c = await db.customer.create({
    data: { userId, name: lead.name, phone: lead.phone, email: lead.email, address: lead.city, notes: "Érdeklődő a kalkulátorból" },
  });
  return c.id;
}

/** Car mechanics: the vehicle by plate (existing or new, linked to the customer). */
async function vehicleFor(userId: string, customerId: string, extra: Record<string, unknown>) {
  const plate = typeof extra.rendszam === "string" ? normalizePlate(extra.rendszam) : "";
  if (plate.length < 3) return null;
  const existing = await db.vehicle.findUnique({ where: { userId_plate: { userId, plate } } });
  if (existing) return existing.id;
  const car = typeof extra.auto === "string" ? extra.auto.trim().slice(0, 60) : "";
  try {
    const v = await db.vehicle.create({ data: { userId, customerId, plate, make: car } });
    return v.id;
  } catch {
    // created by a concurrent request in the meantime
    return (await db.vehicle.findUnique({ where: { userId_plate: { userId, plate } } }))?.id ?? null;
  }
}

/**
 * "Ajánlat készítése ebből": a draft quote with the lead's stored items at the tradesperson's
 * CURRENT prices, for an existing customer (same phone) or a new one.
 *
 * Exactly one quote per lead, even on a double click (D1 has no transactions): the quote is created
 * first and then claimed with a conditional update (`quoteId IS NULL`). Whoever loses the race
 * deletes its own quote and gets the winner's.
 */
export async function quoteFromLead(owner: Owner, leadId: string): Promise<{ quoteId: string } | { error: string }> {
  const lead = await db.lead.findFirst({ where: { id: leadId, userId: owner.id } });
  if (!lead) return { error: "Az érdeklődő nem található." };
  if (lead.quoteId) return { quoteId: lead.quoteId };
  if (lead.anonymizedAt) return { error: "Ennek az érdeklődőnek az adatait már töröltük." };

  const customerId = await customerFor(owner.id, lead);
  const extra = parseJsonObject(lead.extra);
  const vehicleId = lead.trade === "autoszerelo" ? await vehicleFor(owner.id, customerId, extra) : null;

  // stored items -> current price-list prices (by the calculator's link, else by name)
  const draft = parseDraftItems(lead.draftItems);
  const links = lead.calculatorId
    ? await db.calculatorItem.findMany({ where: { calculatorId: lead.calculatorId, calculator: { userId: owner.id } }, include: { catalogItem: true } })
    : [];
  const own = await db.catalogItem.findMany({ where: { userId: owner.id, name: { in: draft.map((d) => d.name) } } });
  const items = draft.map((d) => {
    const c = links.find((l) => l.key === d.key)?.catalogItem ?? own.find((o) => o.name === d.name) ?? null;
    return {
      name: c?.name ?? d.name,
      unit: c?.unit ?? d.unit,
      quantity: d.quantity,
      materialUnitPrice: c?.materialPrice ?? 0,
      laborUnitPrice: c?.laborPrice ?? 0,
      catalogItemId: c?.id ?? null,
    };
  });

  const answers = parseJsonObject(lead.answers);
  const labels = Array.isArray(answers.labels) ? (answers.labels as { question: string; answer: string }[]) : [];
  const notes = [
    `Kalkulátoros érdeklődés (${bandDisplay(lead.bandMin, lead.bandMax).text}).`,
    ...labels.map((l) => `${l.question} ${l.answer}`),
    lead.message ? `Az ügyfél megjegyzése: ${lead.message}` : "",
  ]
    .filter(Boolean)
    .join("\n")
    .slice(0, 5000);

  const quote = await createQuote(owner.id, {
    title: isTradeId(lead.trade) ? TEMPLATES[lead.trade].quoteTitle : "Árajánlat",
    customerId,
    vehicleId,
    odometerKm: null,
    discountPercent: 0,
    validUntil: null,
    notes,
    vatMode: owner.vatMode,
    vatRate: vatRateFor(owner.vatMode, owner.vatRate),
    items,
  });

  const claimed = await db.lead.updateMany({
    where: { id: lead.id, userId: owner.id, quoteId: null },
    data: { quoteId: quote.id, status: "QUOTED", readAt: lead.readAt ?? new Date() },
  });
  if (claimed.count === 1) return { quoteId: quote.id };

  // lost the race: drop ours, use theirs
  await db.quote.deleteMany({ where: { id: quote.id, userId: owner.id } });
  const winner = await db.lead.findFirst({ where: { id: lead.id, userId: owner.id }, select: { quoteId: true } });
  return winner?.quoteId ? { quoteId: winner.quoteId } : { error: "Nem sikerült, próbáld újra." };
}
