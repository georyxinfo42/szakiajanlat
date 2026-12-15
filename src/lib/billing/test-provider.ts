import "server-only";
import { db } from "../db";
import { randomToken } from "../tokens";
import { planGrossHuf, type PlanId } from "../plans";
import { processBillingEvent } from "./sync";
import { LIVE_STATUSES, type SubscriptionSource, type SubSnapshot } from "./types";
import type { PaymentProvider } from "../payments";

/**
 * Test payments (development only, never in production): no money moves. The Subscription row
 * plays the part of Stripe's copy of the subscription, and every change goes through the same
 * event handlers (processBillingEvent) as a real webhook, so the app's side is exercised as is.
 */
const PERIOD_MS = 30 * 24 * 60 * 60 * 1000;
const evtId = () => `test_evt_${randomToken(9)}`;

export class TestSource implements SubscriptionSource {
  async getSubscription(id: string): Promise<SubSnapshot | null> {
    const row = await db.subscription.findUnique({ where: { stripeSubscriptionId: id } });
    if (!row || !row.currentPeriodEnd) return null;
    return {
      id,
      customerId: row.stripeCustomerId ?? `test_cus_${row.userId}`,
      userId: row.userId,
      plan: row.plan as PlanId,
      status: row.status,
      currentPeriodEnd: row.currentPeriodEnd,
      cancelAtPeriodEnd: row.cancelAtPeriodEnd,
    };
  }
}

const source = new TestSource();

async function liveRow(userId: string) {
  const row = await db.subscription.findUnique({ where: { userId } });
  if (!row?.stripeSubscriptionId || !LIVE_STATUSES.has(row.status)) throw new Error("no live test subscription");
  return row as typeof row & { stripeSubscriptionId: string; currentPeriodEnd: Date };
}

async function paid(subscriptionId: string, plan: PlanId, now: Date) {
  await processBillingEvent(
    { id: evtId(), type: "invoice.paid", invoice: { id: `test_in_${randomToken(9)}`, subscriptionId, amountPaidHuf: planGrossHuf(plan), paidAt: now } },
    source,
    now,
  );
}

export class TestPaymentProvider implements PaymentProvider {
  readonly isTest = true;

  async checkoutUrl(a: { userId: string; plan: PlanId; successUrl: string }) {
    const now = new Date();
    const id = `test_sub_${randomToken(9)}`;
    const data = {
      stripeCustomerId: `test_cus_${a.userId}`,
      stripeSubscriptionId: id,
      plan: a.plan,
      status: "active",
      currentPeriodEnd: new Date(now.getTime() + PERIOD_MS),
      cancelAtPeriodEnd: false,
    };
    await db.subscription.upsert({ where: { userId: a.userId }, create: { userId: a.userId, ...data }, update: data });
    console.log(`[payments:test] ${a.plan}: ${planGrossHuf(a.plan)} Ft (teszt, nincs valódi terhelés)`);
    await processBillingEvent({ id: evtId(), type: "checkout.session.completed", subscriptionId: id }, source, now);
    await paid(id, a.plan, now);
    return a.successUrl;
  }

  async portalUrl() {
    return "/app/elofizetes/teszt-portal";
  }

  async changePlan(a: { userId: string; plan: PlanId }) {
    const row = await liveRow(a.userId);
    await db.subscription.update({ where: { userId: a.userId }, data: { plan: a.plan } });
    await processBillingEvent({ id: evtId(), type: "customer.subscription.updated", subscriptionId: row.stripeSubscriptionId }, source);
  }
}

/** Test portal and simulation tools (development only). */
export const testBilling = {
  async setCancel(userId: string, cancel: boolean) {
    const row = await liveRow(userId);
    await db.subscription.update({ where: { userId }, data: { cancelAtPeriodEnd: cancel } });
    await processBillingEvent({ id: evtId(), type: "customer.subscription.updated", subscriptionId: row.stripeSubscriptionId }, source);
  },

  /** The billing date arrives now: renewal (with a pending downgrade applied), or the end if cancelled. */
  async renew(userId: string, now = new Date()) {
    const row = await liveRow(userId);
    if (row.cancelAtPeriodEnd) {
      await db.subscription.update({ where: { userId }, data: { status: "canceled", currentPeriodEnd: now } });
      await db.user.update({ where: { id: userId }, data: { subscriptionEndsAt: now } });
      await processBillingEvent({ id: evtId(), type: "customer.subscription.deleted", subscriptionId: row.stripeSubscriptionId }, source, now);
      return;
    }
    await db.subscription.update({
      where: { userId },
      data: { status: "active", currentPeriodEnd: new Date(Math.max(now.getTime(), row.currentPeriodEnd.getTime()) + PERIOD_MS) },
    });
    await paid(row.stripeSubscriptionId, row.plan as PlanId, now);
  },

  /** The card is declined at the billing date. */
  async fail(userId: string) {
    const row = await liveRow(userId);
    await db.subscription.update({ where: { userId }, data: { status: "past_due" } });
    await processBillingEvent({ id: evtId(), type: "invoice.payment_failed", subscriptionId: row.stripeSubscriptionId }, source);
  },

  /** Stripe gave up after the retries: the subscription ends and access stops now. */
  async expire(userId: string, now = new Date()) {
    const row = await liveRow(userId);
    await db.subscription.update({ where: { userId }, data: { status: "canceled", currentPeriodEnd: now } });
    await db.user.update({ where: { id: userId }, data: { subscriptionEndsAt: now } });
    await processBillingEvent({ id: evtId(), type: "customer.subscription.deleted", subscriptionId: row.stripeSubscriptionId }, source, now);
  },
};
