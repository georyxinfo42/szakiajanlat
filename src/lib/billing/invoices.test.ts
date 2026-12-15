import { describe, expect, it } from "vitest";
import { db } from "../db";
import { processBillingEvent } from "./sync";
import { issueBillingDocument, recordBillingDocument, SzamlazzProvider, type InvoiceProvider } from "./invoices";
import { buildInvoiceXml, checkAmounts, parseIssueResponse, parseQueryResponse, type InvoiceInput } from "./szamlazz-xml";
import type { SubSnapshot, SubscriptionSource } from "./types";
import { planGrossHuf, splitGross } from "../plans";

let n = 0;
const uid = () => `${Date.now()}${n++}`;
const DAY = 864e5;

/** Számlázz.hu stand-in: counts invoices, can be down, can "lose" the answer after issuing. */
class FakeAgent implements InvoiceProvider {
  readonly isTest = true;
  issued = new Map<string, string>();
  calls = 0;
  down = false;
  loseAnswer = false;
  async issue(i: InvoiceInput) {
    this.calls++;
    if (this.down) throw new Error("Számlázz.hu 1: karbantartás");
    await new Promise((r) => setTimeout(r, 5));
    const number = `E-SZA-2026-${this.issued.size + 1}`;
    this.issued.set(i.externalId, number);
    if (this.loseAnswer) throw new Error("timeout");
    return { invoiceNumber: number };
  }
  async findByExternalId(id: string) {
    if (this.down) throw new Error("down");
    return this.issued.get(id) ?? null;
  }
}

async function paidUser() {
  const u = await db.user.create({ data: { email: `inv${uid()}@t.hu`, passwordHash: "x", trialEndsAt: new Date() } });
  await db.billingProfile.create({
    data: { userId: u.id, name: "Kovács & Társa <Kft>", postalCode: "1111", city: "Budapest", address: "Fő utca 1.", taxNumber: "12345678-1-42", email: u.email },
  });
  const sub: SubSnapshot = { id: `sub_${uid()}`, customerId: `cus_${uid()}`, userId: u.id, plan: "BASIC", status: "active", currentPeriodEnd: new Date(Date.now() + 30 * DAY), cancelAtPeriodEnd: false };
  const source: SubscriptionSource = { getSubscription: async () => sub };
  return { u, sub, source };
}
const paid = (sub: SubSnapshot, huf = planGrossHuf("BASIC"), invoiceId = `in_${uid()}`) => ({
  id: `evt_${uid()}`,
  type: "invoice.paid" as const,
  invoice: { id: invoiceId, subscriptionId: sub.id, amountPaidHuf: huf, paidAt: new Date() },
});

describe("automatic invoice", () => {
  it("one invoice per payment, also when the event comes twice", async () => {
    const { u, sub, source } = await paidUser();
    const agent = new FakeAgent();
    const evt = paid(sub);
    await processBillingEvent(evt, source, new Date(), agent);
    await processBillingEvent({ ...evt, id: `evt_${uid()}` }, source, new Date(), agent); // Stripe resends with a new event id
    const docs = await db.billingDocument.findMany({ where: { userId: u.id } });
    expect(docs).toHaveLength(1);
    expect(docs[0]).toMatchObject({ status: "ISSUED", invoiceNumber: "E-SZA-2026-1", grossHuf: 6337, netHuf: 4990, vatHuf: 1347, vatRate: "27" });
    expect(agent.calls).toBe(1);
  });

  it("0 Ft payment: access, no invoice", async () => {
    const { u, sub, source } = await paidUser();
    await processBillingEvent(paid(sub, 0), source, new Date(), new FakeAgent());
    expect(await db.billingDocument.count({ where: { userId: u.id } })).toBe(0);
    expect((await db.user.findUniqueOrThrow({ where: { id: u.id } })).subscriptionStatus).toBe("ACTIVE");
  });

  it("Számlázz.hu down: access stays, FAILED, 500 for Stripe; after recovery the retry issues it once", async () => {
    const { u, sub, source } = await paidUser();
    const agent = new FakeAgent();
    agent.down = true;
    const evt = paid(sub);
    await expect(processBillingEvent(evt, source, new Date(), agent)).rejects.toThrow(/karbantartás/);
    expect((await db.user.findUniqueOrThrow({ where: { id: u.id } })).subscriptionStatus).toBe("ACTIVE");
    expect(await db.billingDocument.findUniqueOrThrow({ where: { stripeInvoiceId: evt.invoice.id } })).toMatchObject({ status: "FAILED", lastError: expect.stringContaining("karbantartás") });
    expect(await db.stripeEvent.findUnique({ where: { id: evt.id } })).toBeNull();

    agent.down = false;
    expect(await processBillingEvent(evt, source, new Date(), agent)).toBe("done");
    expect(await db.billingDocument.findUniqueOrThrow({ where: { stripeInvoiceId: evt.invoice.id } })).toMatchObject({ status: "ISSUED", attempts: 2 });
  });

  it("issued but the answer was lost: the retry finds it by external id instead of issuing again", async () => {
    const { sub, source } = await paidUser();
    const agent = new FakeAgent();
    agent.loseAnswer = true;
    const evt = paid(sub);
    await expect(processBillingEvent(evt, source, new Date(), agent)).rejects.toThrow();
    agent.loseAnswer = false;
    await processBillingEvent(evt, source, new Date(), agent);
    expect(agent.calls).toBe(1);
    expect((await db.billingDocument.findUniqueOrThrow({ where: { stripeInvoiceId: evt.invoice.id } })).invoiceNumber).toBe("E-SZA-2026-1");
  });

  it("two parallel requests: only one reaches Számlázz.hu", async () => {
    const { u } = await paidUser();
    const agent = new FakeAgent();
    const doc = await recordBillingDocument({ userId: u.id, plan: "PRO", stripeInvoiceId: `in_${uid()}`, amountPaidHuf: planGrossHuf("PRO"), paidAt: new Date(), periodEnd: new Date() });
    const results = await Promise.allSettled([issueBillingDocument(doc!.stripeInvoiceId, agent), issueBillingDocument(doc!.stripeInvoiceId, agent)]);
    expect(agent.calls).toBe(1);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    // the loser's 500 makes Stripe retry later; by then it is ISSUED and nothing more happens
    await issueBillingDocument(doc!.stripeInvoiceId, agent);
    expect(agent.calls).toBe(1);
  });

  it("no invoicing configured (production without a key): FAILED and an error, never silently skipped", async () => {
    const { sub, source } = await paidUser();
    const evt = paid(sub);
    await expect(processBillingEvent(evt, source, new Date(), null)).rejects.toThrow(/SZAMLAZZ_AGENT_KEY/);
    expect((await db.billingDocument.findUniqueOrThrow({ where: { stripeInvoiceId: evt.invoice.id } })).status).toBe("FAILED");
  });
});

const input: InvoiceInput = {
  externalId: "in_1Abc",
  buyer: { name: "Kovács & Társa <Kft>", postalCode: "1111", city: "Budapest", address: "Fő utca 1.", taxNumber: "12345678-1-42", email: "a@b.hu" },
  description: "SzakiAjánlat előfizetés",
  vatRate: "27",
  ...splitGross(6337, "27"),
  chargedHuf: 6337,
  paidAt: new Date("2026-12-31T23:30:00Z"), // already 1 January in Budapest
};

describe("Számla Agent XML", () => {
  it("keeps the fixed element order, escapes text, uses Budapest dates", () => {
    const xml = buildInvoiceXml(input, { agentKey: "KEY", eInvoice: false });
    const order = ["<beallitasok>", "<szamlaagentkulcs>KEY", "<eszamla>false", "<szamlaLetoltes>", "<valaszVerzio>", "<szamlaKulsoAzon>in_1Abc", "<fejlec>", "<keltDatum>2027-01-01", "<teljesitesDatum>", "<fizetesiHataridoDatum>", "<fizmod>Bankkártya", "<penznem>HUF", "<szamlaNyelve>hu", "<rendelesSzam>in_1Abc", "<fizetve>true", "<elado>", "<vevo>", "<nev>Kovács &amp; Társa &lt;Kft&gt;", "<irsz>", "<telepules>", "<cim>", "<email>", "<sendEmail>true", "<adoszam>12345678-1-42", "<tetelek>", "<megnevezes>", "<mennyiseg>1", "<mennyisegiEgyseg>", "<nettoEgysegar>4990", "<afakulcs>27", "<nettoErtek>4990", "<afaErtek>1347", "<bruttoErtek>6337"];
    let at = -1;
    for (const tag of order) {
      const i = xml.indexOf(tag);
      expect(i, tag).toBeGreaterThan(at);
      at = i;
    }
  });

  it("checks the amounts against the charge and the VAT rate", () => {
    expect(checkAmounts(input)).toBeNull();
    for (const g of [planGrossHuf("BASIC"), planGrossHuf("PRO"), 1, 999_999]) expect(checkAmounts({ vatRate: "27", ...splitGross(g, "27"), chargedHuf: g })).toBeNull();
    expect(checkAmounts({ ...input, chargedHuf: 6338 })).toMatch(/levont/);
    expect(checkAmounts({ ...input, vatHuf: 1340, grossHuf: 6330, chargedHuf: 6330 })).toMatch(/áfa/);
    expect(checkAmounts({ vatRate: "AAM", ...splitGross(4990, "AAM"), chargedHuf: 4990 })).toBeNull();
  });

  it("reads errors from headers even with HTTP 200, and URL-decodes the invoice number", () => {
    expect(parseIssueResponse(200, new Headers({ szlahu_error_code: "57", szlahu_error: "Hib%C3%A1s+XML" }), "")).toEqual({ ok: false, code: "57", error: "Hibás XML" });
    expect(parseIssueResponse(200, new Headers({ szlahu_szamlaszam: "E-SZA%2F2026-12", szlahu_bruttovegosszeg: "6337" }), "xmlagentresponse=DONE")).toEqual({ ok: true, invoiceNumber: "E-SZA/2026-12", grossHuf: 6337 });
    expect(parseIssueResponse(200, new Headers(), "[ERR] valami ------------ rest").ok).toBe(false);
    expect(parseQueryResponse(new Headers({ szlahu_error_code: "7" }), "")).toEqual({ found: null });
    expect(parseQueryResponse(new Headers(), "<szamla><alap><szamlaszam>E-1</szamlaszam></alap></szamla>")).toEqual({ found: "E-1" });
  });

  it("posts the XML as the action-xmlagentxmlfile file (mocked HTTP)", async () => {
    let field = "";
    const fake = (async (_url: string, init: RequestInit) => {
      field = [...(init.body as FormData).keys()][0];
      return new Response("xmlagentresponse=DONE", { headers: { szlahu_szamlaszam: "E-9" } });
    }) as unknown as typeof fetch;
    expect(await new SzamlazzProvider("k", false, fake).issue(input)).toEqual({ invoiceNumber: "E-9" });
    expect(field).toBe("action-xmlagentxmlfile");
  });
});
