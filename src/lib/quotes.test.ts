import { describe, it, expect, beforeAll } from "vitest";
import { db } from "./db";
import { createQuote, duplicateQuote, getOwnQuote, type QuoteData } from "./quotes";

const base: QuoteData = {
  title: "Teszt munka",
  customerId: null,
  vehicleId: null,
  odometerKm: null,
  discountPercent: 0,
  validUntil: null,
  notes: "",
  vatMode: "AFA27",
  vatRate: 27,
  items: [{ name: "Festés", unit: "m²", quantity: 10, materialUnitPrice: 400, laborUnitPrice: 1300, catalogItemId: null }],
};

let userA: string;
let userB: string;

beforeAll(async () => {
  const mk = (email: string) =>
    db.user.create({ data: { email, passwordHash: "x", trialEndsAt: new Date(Date.now() + 864e5) } });
  userA = (await mk(`a${Date.now()}@t.hu`)).id;
  userB = (await mk(`b${Date.now()}@t.hu`)).id;
});

describe("quote numbering", () => {
  it("numbers quotes per user and year: 2026/0001, 2026/0002", async () => {
    const d = new Date(2026, 4, 1);
    const q1 = await createQuote(userA, base, d);
    const q2 = await createQuote(userA, base, d);
    expect(q1.number).toBe("2026/0001");
    expect(q2.number).toBe("2026/0002");
  });

  it("restarts numbering in a new year and per user", async () => {
    expect((await createQuote(userA, base, new Date(2027, 0, 2))).number).toBe("2027/0001");
    expect((await createQuote(userB, base, new Date(2026, 4, 1))).number).toBe("2026/0001");
  });

  it("gives every quote a unique, long public token", async () => {
    const q1 = await createQuote(userA, base);
    const q2 = await createQuote(userA, base);
    expect(q1.publicToken).not.toBe(q2.publicToken);
    expect(q1.publicToken.length).toBeGreaterThanOrEqual(32);
  });
});

describe("duplicateQuote", () => {
  it("copies items into a new draft with a new number and token", async () => {
    const orig = await createQuote(userA, base, new Date(2026, 4, 1));
    await db.quote.update({ where: { id: orig.id }, data: { status: "ACCEPTED" } });
    const copy = await duplicateQuote(userA, orig.id, new Date(2026, 5, 1));
    expect(copy).not.toBeNull();
    expect(copy!.status).toBe("DRAFT");
    expect(copy!.number).not.toBe(orig.number);
    expect(copy!.publicToken).not.toBe(orig.publicToken);
    const full = await getOwnQuote(userA, copy!.id);
    expect(full!.items).toHaveLength(1);
    expect(full!.title).toContain("másolat");
  });

  it("refuses to duplicate another user's quote", async () => {
    const orig = await createQuote(userA, base);
    expect(await duplicateQuote(userB, orig.id)).toBeNull();
    expect(await getOwnQuote(userB, orig.id)).toBeNull();
  });
});
