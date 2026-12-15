import { describe, expect, it } from "vitest";
import type Stripe from "stripe";
import { db } from "../db";
import { hufToStripe, stripeToHuf } from "./money";
import { makeStripe, planFromLookupKey, subSnapshot, toBillingEvent, verifyStripeEvent } from "./stripe";
import { processBillingEvent } from "./sync";
import { TestPaymentProvider, testBilling } from "./test-provider";
import type { BillingEvent, SubSnapshot, SubscriptionSource } from "./types";
import { planGrossHuf } from "../plans";

const DAY = 864e5;
let n = 0;
const uid = () => `${Date.now()}${n++}`;

async function mkUser(plan = "BASIC") {
  const u = await db.user.create({ data: { email: `bill${uid()}@t.hu`, passwordHash: "x", plan, trialEndsAt: new Date(Date.now() - DAY) } });
  await db.billingProfile.create({
    data: { userId: u.id, name: "Teszt Kft.", postalCode: "1111", city: "Budapest", address: "Fő utca 1.", taxNumber: "12345678-1-42", email: u.email },
  });
  return u;
}

/** Stands in for Stripe: the "fresh" subscription the handlers read. */
class FakeSource implements SubscriptionSource {
  subs = new Map<string, SubSnapshot>();
  fail = false;
  async getSubscription(id: string) {
    if (this.fail) throw new Error("Stripe down");
    return this.subs.get(id) ?? null;
  }
}

function setup(userId: string, plan: "BASIC" | "PRO" = "BASIC", periodEnd = new Date(Date.now() + 30 * DAY)) {
  const source = new FakeSource();
  const sub: SubSnapshot = { id: `sub_${uid()}`, customerId: `cus_${uid()}`, userId, plan, status: "active", currentPeriodEnd: periodEnd, cancelAtPeriodEnd: false };
  source.subs.set(sub.id, sub);
  return { source, sub };
}
const paidEvt = (sub: SubSnapshot, huf = 6337): BillingEvent => ({
  id: `evt_${uid()}`,
  type: "invoice.paid",
  invoice: { id: `in_${uid()}`, subscriptionId: sub.id, amountPaidHuf: huf, paidAt: new Date() },
});
const subEvt = (sub: SubSnapshot, type: "customer.subscription.updated" | "customer.subscription.deleted" = "customer.subscription.updated"): BillingEvent => ({
  id: `evt_${uid()}`,
  type,
  subscriptionId: sub.id,
});
const user = (id: string) => db.user.findUniqueOrThrow({ where: { id } });
const row = (userId: string) => db.subscription.findUniqueOrThrow({ where: { userId } });

describe("HUF to Stripe", () => {
  it("uses two decimals: 4 990 Ft is 499000", () => {
    expect(hufToStripe(4990)).toBe(499000);
    expect(stripeToHuf(499000)).toBe(4990);
    expect(hufToStripe(planGrossHuf("PRO"))).toBe(1257300);
    expect(() => hufToStripe(4990.5)).toThrow();
    expect(() => hufToStripe(-1)).toThrow();
  });
});

describe("Stripe objects (API 2026-11-18.endive)", () => {
  const stripeSub = {
    id: "sub_1",
    customer: "cus_1",
    status: "active",
    metadata: { userId: "u1" },
    cancel_at_period_end: false,
    cancel_at: null,
    items: { data: [{ id: "si_1", current_period_end: 1_800_000_000, price: { lookup_key: "szakiajanlat_pro_monthly" } }] },
  } as unknown as Stripe.Subscription;

  it("reads the plan from the lookup_key and the period from the item", () => {
    expect(subSnapshot(stripeSub)).toEqual({
      id: "sub_1",
      customerId: "cus_1",
      userId: "u1",
      plan: "PRO",
      status: "active",
      currentPeriodEnd: new Date(1_800_000_000_000),
      cancelAtPeriodEnd: false,
    });
    expect(subSnapshot({ ...stripeSub, cancel_at: 1_800_000_000 } as Stripe.Subscription).cancelAtPeriodEnd).toBe(true);
    expect(() => planFromLookupKey("other")).toThrow();
  });

  it("finds the invoice's subscription under parent.subscription_details", () => {
    const e = {
      id: "evt_1",
      type: "invoice.paid",
      created: 1_700_000_000,
      data: { object: { id: "in_1", amount_paid: 633700, status_transitions: { paid_at: 1_700_000_100 }, parent: { subscription_details: { subscription: "sub_1" } } } },
    } as unknown as Stripe.Event;
    expect(toBillingEvent(e)).toEqual({
      id: "evt_1",
      type: "invoice.paid",
      invoice: { id: "in_1", subscriptionId: "sub_1", amountPaidHuf: 6337, paidAt: new Date(1_700_000_100_000) },
    });
    expect(toBillingEvent({ id: "evt_2", type: "customer.created", data: { object: {} } } as unknown as Stripe.Event)).toEqual({ id: "evt_2", type: "ignored" });
  });

  it("verifies the signature on the raw body", async () => {
    const stripe = makeStripe("sk_test_dummy");
    const payload = JSON.stringify({ id: "evt_sig", object: "event", type: "invoice.paid", data: { object: {} } });
    const header = await stripe.webhooks.generateTestHeaderStringAsync({ payload, secret: "whsec_test" });
    expect((await verifyStripeEvent(stripe, payload, header, "whsec_test")).id).toBe("evt_sig");
    await expect(verifyStripeEvent(stripe, payload.replace("evt_sig", "evt_xxx"), header, "whsec_test")).rejects.toThrow();
    await expect(verifyStripeEvent(stripe, payload, header, "whsec_other")).rejects.toThrow();
  });
});

describe("webhook handling", () => {
  it("access comes from the paid invoice, in either order", async () => {
    for (const order of ["checkout-first", "invoice-first"]) {
      const u = await mkUser();
      const { source, sub } = setup(u.id, "PRO");
      const checkout: BillingEvent = { id: `evt_${uid()}`, type: "checkout.session.completed", subscriptionId: sub.id };
      if (order === "checkout-first") {
        await processBillingEvent(checkout, source);
        expect((await user(u.id)).subscriptionEndsAt).toBeNull(); // no access before payment
        await processBillingEvent(paidEvt(sub), source);
      } else {
        await processBillingEvent(paidEvt(sub), source);
        await processBillingEvent(checkout, source);
      }
      const after = await user(u.id);
      expect(after).toMatchObject({ subscriptionStatus: "ACTIVE", plan: "PRO", subscriptionEndsAt: sub.currentPeriodEnd });
      expect(await row(u.id)).toMatchObject({ stripeSubscriptionId: sub.id, status: "active" });
    }
  });

  it("the same event twice is processed once", async () => {
    const u = await mkUser();
    const { source, sub } = setup(u.id);
    await processBillingEvent(paidEvt(sub), source);
    sub.status = "past_due";
    const failed: BillingEvent = { id: `evt_${uid()}`, type: "invoice.payment_failed", subscriptionId: sub.id };
    expect(await processBillingEvent(failed, source)).toBe("done");
    expect(await processBillingEvent(failed, source)).toBe("duplicate");
    expect(await db.notification.count({ where: { userId: u.id, type: "BILLING" } })).toBe(1);
  });

  it("renewal moves the end date; a failed card keeps access until the period ends", async () => {
    const u = await mkUser();
    const { source, sub } = setup(u.id);
    await processBillingEvent(paidEvt(sub), source);
    const firstEnd = sub.currentPeriodEnd;
    sub.currentPeriodEnd = new Date(firstEnd.getTime() + 30 * DAY);
    await processBillingEvent(paidEvt(sub), source);
    expect((await user(u.id)).subscriptionEndsAt).toEqual(sub.currentPeriodEnd);

    sub.status = "past_due";
    await processBillingEvent({ id: `evt_${uid()}`, type: "invoice.payment_failed", subscriptionId: sub.id }, source);
    expect((await row(u.id)).status).toBe("past_due");
    expect((await user(u.id)).subscriptionEndsAt).toEqual(sub.currentPeriodEnd);
    expect((await db.notification.findFirstOrThrow({ where: { userId: u.id, type: "BILLING" } })).message).toContain("kártyádat");
  });

  it("an error records nothing, so Stripe's retry runs it again", async () => {
    const u = await mkUser();
    const { source, sub } = setup(u.id);
    const evt = paidEvt(sub);
    source.fail = true;
    await expect(processBillingEvent(evt, source)).rejects.toThrow();
    expect(await db.stripeEvent.findUnique({ where: { id: evt.id } })).toBeNull();
    source.fail = false;
    expect(await processBillingEvent(evt, source)).toBe("done");
    expect((await user(u.id)).subscriptionStatus).toBe("ACTIVE");
  });

  it("upgrade applies now; downgrade waits for the next paid period; a replayed old invoice changes nothing", async () => {
    const u = await mkUser();
    const { source, sub } = setup(u.id, "BASIC");
    const firstPaid = paidEvt(sub);
    await processBillingEvent(firstPaid, source);
    sub.plan = "PRO";
    await processBillingEvent(subEvt(sub), source);
    expect((await user(u.id)).plan).toBe("PRO");
    expect((await row(u.id)).pendingPlan).toBeNull();

    sub.plan = "BASIC";
    await processBillingEvent(subEvt(sub), source);
    expect((await user(u.id)).plan).toBe("PRO");
    expect((await row(u.id)).pendingPlan).toBe("BASIC");
    // the same period's invoice again (new event id, as with a resend)
    await processBillingEvent({ ...firstPaid, id: `evt_${uid()}` }, source);
    expect((await user(u.id)).plan).toBe("PRO");

    sub.currentPeriodEnd = new Date(sub.currentPeriodEnd.getTime() + 30 * DAY);
    await processBillingEvent(paidEvt(sub), source);
    expect((await user(u.id)).plan).toBe("BASIC");
    expect((await row(u.id)).pendingPlan).toBeNull();
  });

  it("cancellation keeps the paid period; an old subscription's late event and a second live one are not applied", async () => {
    const u = await mkUser();
    const { source, sub } = setup(u.id);
    await processBillingEvent(paidEvt(sub), source);
    sub.status = "canceled";
    await processBillingEvent(subEvt(sub, "customer.subscription.deleted"), source);
    expect((await row(u.id)).status).toBe("canceled");
    expect((await user(u.id)).subscriptionEndsAt).toEqual(sub.currentPeriodEnd);

    // subscribes again
    const second: SubSnapshot = { ...sub, id: `sub_${uid()}`, status: "active", currentPeriodEnd: new Date(Date.now() + 60 * DAY) };
    source.subs.set(second.id, second);
    await processBillingEvent(paidEvt(second), source);
    expect((await row(u.id)).stripeSubscriptionId).toBe(second.id);
    // the first one's late event does not overwrite it
    await processBillingEvent(subEvt(sub), source);
    expect((await row(u.id)).stripeSubscriptionId).toBe(second.id);
    // a third, also live: not applied (the operator gets an alert)
    const third: SubSnapshot = { ...second, id: `sub_${uid()}` };
    source.subs.set(third.id, third);
    await processBillingEvent(subEvt(third), source);
    expect((await row(u.id)).stripeSubscriptionId).toBe(second.id);
  });

  it("a subscription without our userId metadata is ignored", async () => {
    const source = new FakeSource();
    const sub: SubSnapshot = { id: `sub_${uid()}`, customerId: "c", userId: null, plan: "PRO", status: "active", currentPeriodEnd: new Date(), cancelAtPeriodEnd: false };
    source.subs.set(sub.id, sub);
    expect(await processBillingEvent(paidEvt(sub), source)).toBe("done");
    expect(await db.subscription.findUnique({ where: { stripeSubscriptionId: sub.id } })).toBeNull();
  });
});

describe("test provider (development)", () => {
  it("pays, renews, cancels at the period end", async () => {
    const u = await mkUser();
    const p = new TestPaymentProvider();
    expect(await p.checkoutUrl({ userId: u.id, plan: "BASIC", successUrl: "/ok" })).toBe("/ok");
    const first = await user(u.id);
    expect(first).toMatchObject({ subscriptionStatus: "ACTIVE", plan: "BASIC" });

    await p.changePlan({ userId: u.id, plan: "PRO" });
    expect((await user(u.id)).plan).toBe("PRO");

    await testBilling.renew(u.id);
    expect((await user(u.id)).subscriptionEndsAt!.getTime()).toBeGreaterThan(first.subscriptionEndsAt!.getTime());

    await testBilling.setCancel(u.id, true);
    expect((await row(u.id)).cancelAtPeriodEnd).toBe(true);
    await testBilling.renew(u.id); // the billing date arrives: it ends instead
    expect((await row(u.id)).status).toBe("canceled");
    expect((await user(u.id)).subscriptionEndsAt!.getTime()).toBeLessThanOrEqual(Date.now());
  });
});
