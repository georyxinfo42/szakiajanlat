import "server-only";
import { db } from "../db";
import { PLANS, splitGross, type PlanId } from "../plans";
import { SELLER } from "../seller";
import { formatDate } from "../format";
import { alertSeller } from "./alert";
import { buildInvoiceXml, buildQueryXml, checkAmounts, checkBuyer, parseIssueResponse, parseQueryResponse, type InvoiceInput } from "./szamlazz-xml";

/**
 * Automatic invoice after every paid Stripe invoice.
 * - Számlázz.hu Számla Agent when SZAMLAZZ_AGENT_KEY is set (not yet tried with a real account).
 * - Without it: the test variant in development (logs the XML, returns a TESZT-… number),
 *   and in production no provider: the document stays FAILED and the operator is alerted.
 * No double invoice, no payment without one: one BillingDocument per Stripe invoice (unique),
 * a conditional UPDATE claims the issuing, a retry first asks Számlázz.hu by external id,
 * and a failure makes the webhook answer 500 so Stripe retries.
 */
export interface InvoiceProvider {
  readonly isTest: boolean;
  issue(i: InvoiceInput): Promise<{ invoiceNumber: string }>;
  /** invoice number already issued for this external id, or null */
  findByExternalId(externalId: string): Promise<string | null>;
}

const AGENT_URL = "https://www.szamlazz.hu/szamla/";

export class SzamlazzProvider implements InvoiceProvider {
  readonly isTest = false;
  constructor(
    private agentKey: string,
    private eInvoice: boolean,
    private fetchFn: typeof fetch = fetch,
  ) {}

  private async post(field: string, xml: string) {
    const form = new FormData();
    form.append(field, new Blob([xml], { type: "text/xml" }), "szamla.xml");
    const res = await this.fetchFn(AGENT_URL, { method: "POST", body: form });
    return { status: res.status, headers: res.headers, body: await res.text() };
  }

  async issue(i: InvoiceInput) {
    const r = await this.post("action-xmlagentxmlfile", buildInvoiceXml(i, { agentKey: this.agentKey, eInvoice: this.eInvoice }));
    const parsed = parseIssueResponse(r.status, r.headers, r.body);
    if (!parsed.ok) throw new Error(`Számlázz.hu ${parsed.code}: ${parsed.error}`);
    if (parsed.grossHuf != null && parsed.grossHuf !== i.grossHuf)
      await alertSeller("számla összege eltér", `A ${parsed.invoiceNumber} számla bruttója ${parsed.grossHuf} Ft, a levont összeg ${i.grossHuf} Ft (${i.externalId}).`);
    return { invoiceNumber: parsed.invoiceNumber };
  }

  async findByExternalId(externalId: string) {
    const r = await this.post("action-szamla_agent_xml", buildQueryXml(externalId, this.agentKey));
    const parsed = parseQueryResponse(r.headers, r.body);
    if ("error" in parsed) throw new Error(`Számlázz.hu lekérdezés: ${parsed.error}`);
    return parsed.found;
  }
}

/** Development: nothing leaves the machine. */
export class TestInvoiceProvider implements InvoiceProvider {
  readonly isTest = true;
  async issue(i: InvoiceInput) {
    console.log(`[invoices:test] Számla Agent XML (nincs elküldve):\n${buildInvoiceXml(i, { agentKey: "TESZT", eInvoice: false })}`);
    return { invoiceNumber: `TESZT-${i.paidAt.getFullYear()}-${i.externalId.slice(-6).toUpperCase()}` };
  }
  async findByExternalId(externalId: string) {
    const doc = await db.billingDocument.findUnique({ where: { stripeInvoiceId: externalId } });
    return doc?.status === "ISSUED" ? doc.invoiceNumber : null;
  }
}

type Env = Record<string, string | undefined>;

export function getInvoiceProvider(env: Env = process.env): InvoiceProvider | null {
  if (env.SZAMLAZZ_AGENT_KEY) return new SzamlazzProvider(env.SZAMLAZZ_AGENT_KEY, env.SZAMLAZZ_ESZAMLA === "true");
  if (env.NODE_ENV !== "production") return new TestInvoiceProvider();
  return null;
}

/** A stuck ISSUING (crashed request) may be taken over after this long. */
export const ISSUING_STALE_MS = 10 * 60 * 1000;

/** Step 1: the document row with a snapshot of the buyer, once per Stripe invoice. 0 Ft: no invoice. */
export async function recordBillingDocument(a: { userId: string; plan: PlanId; stripeInvoiceId: string; amountPaidHuf: number; paidAt: Date; periodEnd: Date }) {
  if (a.amountPaidHuf <= 0) return null;
  const existing = await db.billingDocument.findUnique({ where: { stripeInvoiceId: a.stripeInvoiceId } });
  if (existing) return existing;
  const [profile, user] = await Promise.all([
    db.billingProfile.findUnique({ where: { userId: a.userId } }),
    db.user.findUniqueOrThrow({ where: { id: a.userId } }),
  ]);
  const split = splitGross(a.amountPaidHuf, SELLER.vat);
  try {
    return await db.billingDocument.create({
      data: {
        stripeInvoiceId: a.stripeInvoiceId,
        userId: a.userId,
        buyerName: profile?.name ?? (user.companyName || user.name),
        buyerPostalCode: profile?.postalCode ?? "",
        buyerCity: profile?.city ?? "",
        buyerAddress: profile?.address ?? user.address,
        buyerTaxNumber: profile?.taxNumber ?? user.taxNumber,
        buyerEmail: profile?.email ?? user.email,
        plan: a.plan,
        description: `SzakiAjánlat előfizetés, ${PLANS[a.plan].name} csomag, ${formatDate(a.paidAt)} és ${formatDate(a.periodEnd)} között`,
        vatRate: SELLER.vat,
        ...split,
        paidAt: a.paidAt,
      },
    });
  } catch (e) {
    // a parallel delivery created it first
    const again = await db.billingDocument.findUnique({ where: { stripeInvoiceId: a.stripeInvoiceId } });
    if (again) return again;
    throw e;
  }
}

/**
 * Step 2: issue it exactly once. Throws when the invoice is not (yet) issued, so the webhook
 * answers 500 and Stripe retries later.
 */
export async function issueBillingDocument(stripeInvoiceId: string, provider: InvoiceProvider | null, now = new Date()) {
  const claimed = await db.billingDocument.updateMany({
    where: {
      stripeInvoiceId,
      OR: [{ status: "PENDING" }, { status: "FAILED" }, { status: "ISSUING", claimedAt: { lt: new Date(now.getTime() - ISSUING_STALE_MS) } }],
    },
    data: { status: "ISSUING", claimedAt: now, attempts: { increment: 1 } },
  });
  const doc = await db.billingDocument.findUniqueOrThrow({ where: { stripeInvoiceId } });
  if (claimed.count !== 1) {
    if (doc.status === "ISSUED") return doc;
    throw new Error(`invoice for ${stripeInvoiceId} is being issued by another request`);
  }

  const input: InvoiceInput = {
    externalId: doc.stripeInvoiceId,
    buyer: { name: doc.buyerName, postalCode: doc.buyerPostalCode, city: doc.buyerCity, address: doc.buyerAddress, taxNumber: doc.buyerTaxNumber, email: doc.buyerEmail },
    description: doc.description,
    vatRate: doc.vatRate === "AAM" ? "AAM" : "27",
    netHuf: doc.netHuf,
    vatHuf: doc.vatHuf,
    grossHuf: doc.grossHuf,
    chargedHuf: doc.grossHuf,
    paidAt: doc.paidAt,
  };
  try {
    if (!provider) throw new Error("nincs beállítva számlázó (SZAMLAZZ_AGENT_KEY)");
    const problem = checkBuyer(input.buyer) ?? checkAmounts(input);
    if (problem) throw new Error(problem);
    // a retry: the previous attempt may have reached Számlázz.hu before failing here
    const already = doc.attempts > 1 ? await provider.findByExternalId(doc.stripeInvoiceId) : null;
    const invoiceNumber = already ?? (await provider.issue(input)).invoiceNumber;
    return await db.billingDocument.update({ where: { stripeInvoiceId }, data: { status: "ISSUED", invoiceNumber, lastError: "" } });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await db.billingDocument.update({ where: { stripeInvoiceId }, data: { status: "FAILED", lastError: msg.slice(0, 500) } });
    await alertSeller(
      "nem készült el a számla",
      `A ${stripeInvoiceId} fizetéshez (${doc.buyerName}, ${doc.grossHuf} Ft) nem sikerült számlát kiállítani: ${msg}\nA Stripe magától újrapróbálja; ha a hiba marad, állítsd ki kézzel.`,
    );
    throw e;
  }
}
