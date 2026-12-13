import { describe, it, expect, beforeAll } from "vitest";
import { db } from "./db";
import { createQuote } from "./quotes";
import { decidePublicQuote, getPublicQuote, isExpired, isValidToken, recordQuoteOpened } from "./public-quote";

let userId: string;
const base = {
  title: "Csempézés",
  customerId: null,
  vehicleId: null,
  odometerKm: null,
  discountPercent: 0,
  validUntil: null,
  notes: "",
  vatMode: "AAM",
  vatRate: 0,
  items: [{ name: "Burkolás", unit: "m²", quantity: 10, materialUnitPrice: 0, laborUnitPrice: 9500, catalogItemId: null }],
};

beforeAll(async () => {
  userId = (
    await db.user.create({ data: { email: `pq${Date.now()}@t.hu`, passwordHash: "x", trialEndsAt: new Date() } })
  ).id;
});

describe("public quote link", () => {
  it("rejects malformed tokens without a DB lookup", async () => {
    expect(isValidToken("abc")).toBe(false);
    expect(isValidToken("../../etc/passwd")).toBe(false);
    expect(await getPublicQuote("' OR 1=1 --")).toBeNull();
  });

  it("records the first open, marks OPENED and notifies once", async () => {
    const q = await createQuote(userId, base);
    await db.quote.update({ where: { id: q.id }, data: { status: "SENT", sentAt: new Date() } });
    await recordQuoteOpened(q.publicToken);
    await recordQuoteOpened(q.publicToken);
    const after = await db.quote.findUnique({ where: { id: q.id } });
    expect(after!.status).toBe("OPENED");
    expect(after!.openedAt).not.toBeNull();
    expect(await db.notification.count({ where: { userId, type: "QUOTE_OPENED", link: `/app/ajanlatok/${q.id}` } })).toBe(1);
  });

  it("accepts once with a comment and notifies the tradesperson", async () => {
    const q = await createQuote(userId, base);
    const r1 = await decidePublicQuote(q.publicToken, "ACCEPTED", "Jövő héten jó?");
    expect(r1).toEqual({ ok: true, status: "ACCEPTED" });
    const r2 = await decidePublicQuote(q.publicToken, "REJECTED", "");
    expect(r2.ok).toBe(false);
    const after = await db.quote.findUnique({ where: { id: q.id } });
    expect(after!.status).toBe("ACCEPTED");
    expect(after!.customerComment).toBe("Jövő héten jó?");
    expect(await db.notification.count({ where: { userId, type: "QUOTE_ACCEPTED" } })).toBeGreaterThanOrEqual(1);
  });

  it("does not allow accepting an expired quote", async () => {
    const q = await createQuote(userId, { ...base, validUntil: new Date(2020, 0, 1) });
    const r = await decidePublicQuote(q.publicToken, "ACCEPTED", "");
    expect(r.ok).toBe(false);
  });

  it("isExpired counts the whole last day as valid", () => {
    const today = new Date();
    expect(isExpired(today)).toBe(false);
    expect(isExpired(new Date(today.getTime() - 2 * 864e5))).toBe(true);
    expect(isExpired(null)).toBe(false);
  });
});
