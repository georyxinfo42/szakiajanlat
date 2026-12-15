import "server-only";
import Stripe from "stripe";
import { db } from "../db";
import { PLAN_IDS, PLANS, type PlanId } from "../plans";
import { stripeToHuf } from "./money";
import { syncSubscription } from "./sync";
import { LIVE_STATUSES, type BillingEvent, type SubscriptionSource, type SubSnapshot } from "./types";
import type { PaymentProvider } from "../payments";

/**
 * Live payments: Stripe Checkout (mode: subscription) and the Customer Portal.
 * Written against stripe-node 23 / API version 2026-11-18.endive (period dates are on the
 * subscription items; an invoice's subscription is under parent.subscription_details).
 * Not tried against a real Stripe account yet: see DEPLOY.md.
 */
export const STRIPE_API_VERSION = "2026-11-18.endive" as const;

type Env = Record<string, string | undefined>;

export function stripeConfigured(env: Env = process.env): boolean {
  return !!(env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET);
}

export function makeStripe(secretKey: string): Stripe {
  // fetch-based client: works on Cloudflare Workers
  return new Stripe(secretKey, { apiVersion: STRIPE_API_VERSION, httpClient: Stripe.createFetchHttpClient() });
}

export function planFromLookupKey(key: string | null | undefined): PlanId {
  const plan = PLAN_IDS.find((p) => PLANS[p].lookupKey === key);
  if (!plan) throw new Error(`unknown Stripe price lookup_key: ${key ?? "(none)"}`);
  return plan;
}

const idOf = (v: string | { id: string } | null | undefined) => (typeof v === "string" ? v : (v?.id ?? null));

export function subSnapshot(s: Stripe.Subscription): SubSnapshot {
  const item = s.items.data[0];
  if (!item) throw new Error(`subscription ${s.id} has no items`);
  return {
    id: s.id,
    customerId: idOf(s.customer)!,
    userId: s.metadata?.userId || null,
    plan: planFromLookupKey(item.price.lookup_key),
    status: s.status,
    currentPeriodEnd: new Date(item.current_period_end * 1000),
    // the portal may cancel with cancel_at instead of the flag
    cancelAtPeriodEnd: s.cancel_at_period_end || s.cancel_at != null,
  };
}

/** Reduces a verified Stripe event to what the handlers need. */
export function toBillingEvent(e: Stripe.Event): BillingEvent {
  switch (e.type) {
    case "checkout.session.completed": {
      const s = e.data.object;
      return { id: e.id, type: e.type, subscriptionId: idOf(s.subscription) };
    }
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      return { id: e.id, type: e.type, subscriptionId: e.data.object.id };
    case "invoice.paid": {
      const inv = e.data.object;
      return {
        id: e.id,
        type: e.type,
        invoice: {
          id: inv.id!,
          subscriptionId: idOf(inv.parent?.subscription_details?.subscription),
          amountPaidHuf: stripeToHuf(inv.amount_paid),
          paidAt: new Date((inv.status_transitions?.paid_at ?? e.created) * 1000),
        },
      };
    }
    case "invoice.payment_failed": {
      const inv = e.data.object;
      return { id: e.id, type: e.type, subscriptionId: idOf(inv.parent?.subscription_details?.subscription) };
    }
    case "charge.refunded": {
      const c = e.data.object;
      return { id: e.id, type: e.type, chargeId: c.id, amountRefundedHuf: stripeToHuf(c.amount_refunded), customerId: idOf(c.customer) };
    }
    default:
      return { id: e.id, type: "ignored" };
  }
}

/** Verifies the signature on the RAW request body (Web Crypto, so it runs on Workers). */
export async function verifyStripeEvent(stripe: Stripe, rawBody: string, signature: string, secret: string): Promise<Stripe.Event> {
  return stripe.webhooks.constructEventAsync(rawBody, signature, secret, undefined, Stripe.createSubtleCryptoProvider());
}

export class StripeSource implements SubscriptionSource {
  constructor(private stripe: Stripe) {}
  async getSubscription(id: string) {
    try {
      return subSnapshot(await this.stripe.subscriptions.retrieve(id));
    } catch (e) {
      if (e instanceof Stripe.errors.StripeInvalidRequestError && e.code === "resource_missing") return null;
      throw e;
    }
  }
}

export class StripeProvider implements PaymentProvider {
  readonly isTest = false;
  readonly source: StripeSource;
  constructor(private stripe: Stripe) {
    this.source = new StripeSource(stripe);
  }

  private async priceId(plan: PlanId): Promise<string> {
    const prices = await this.stripe.prices.list({ lookup_keys: [PLANS[plan].lookupKey], active: true, limit: 1 });
    const price = prices.data[0];
    if (!price) throw new Error(`no active Stripe price for ${PLANS[plan].lookupKey}: run npm run stripe:setup`);
    return price.id;
  }

  private async customerId(userId: string, email: string): Promise<string> {
    const row = await db.subscription.findUnique({ where: { userId } });
    if (row?.stripeCustomerId) return row.stripeCustomerId;
    // the idempotency key makes two parallel clicks create one customer
    const customer = await this.stripe.customers.create({ email, metadata: { userId } }, { idempotencyKey: `customer-${userId}` });
    await db.subscription.upsert({
      where: { userId },
      create: { userId, stripeCustomerId: customer.id },
      update: { stripeCustomerId: customer.id },
    });
    return customer.id;
  }

  async checkoutUrl(a: { userId: string; email: string; plan: PlanId; successUrl: string; cancelUrl: string }) {
    const session = await this.stripe.checkout.sessions.create({
      mode: "subscription",
      customer: await this.customerId(a.userId, a.email),
      line_items: [{ price: await this.priceId(a.plan), quantity: 1 }],
      client_reference_id: a.userId,
      metadata: { userId: a.userId },
      subscription_data: { metadata: { userId: a.userId } },
      success_url: a.successUrl,
      cancel_url: a.cancelUrl,
      locale: "hu",
    });
    if (!session.url) throw new Error("Stripe returned no checkout URL");
    return session.url;
  }

  async portalUrl(a: { userId: string; returnUrl: string }) {
    const row = await db.subscription.findUnique({ where: { userId: a.userId } });
    if (!row?.stripeCustomerId) throw new Error("no Stripe customer for this user");
    const session = await this.stripe.billingPortal.sessions.create({ customer: row.stripeCustomerId, return_url: a.returnUrl, locale: "hu" });
    return session.url;
  }

  /** No proration: an upgrade applies now and costs more from the next billing date; a downgrade waits for it. */
  async changePlan(a: { userId: string; plan: PlanId }) {
    const row = await db.subscription.findUnique({ where: { userId: a.userId } });
    if (!row?.stripeSubscriptionId || !LIVE_STATUSES.has(row.status)) throw new Error("no live subscription");
    const current = await this.stripe.subscriptions.retrieve(row.stripeSubscriptionId);
    const item = current.items.data[0];
    const updated = await this.stripe.subscriptions.update(current.id, {
      items: [{ id: item.id, price: await this.priceId(a.plan) }],
      proration_behavior: "none",
    });
    await syncSubscription(subSnapshot(updated));
  }
}
