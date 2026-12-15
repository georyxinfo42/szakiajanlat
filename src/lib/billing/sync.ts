import "server-only";
import { db } from "../db";
import { notify } from "../notifications";
import { planRank, type PlanId } from "../plans";
import { formatHuf } from "../format";
import { alertSeller } from "./alert";
import { getInvoiceProvider, issueBillingDocument, recordBillingDocument, type InvoiceProvider } from "./invoices";
import { LIVE_STATUSES, type BillingEvent, type InvoiceSnapshot, type SubscriptionSource, type SubSnapshot } from "./types";

/**
 * Webhook handling, shared by Stripe and the test provider.
 *
 * Events can arrive twice and in any order, so every handler re-reads the subscription from the
 * source (Stripe) and writes that state; nothing is derived from the event's own copy. Access is
 * granted only by a paid invoice, never by the checkout's return URL. The event is recorded in
 * StripeEvent only after everything succeeded; on an error the webhook answers 500 and Stripe retries.
 */
export async function processBillingEvent(
  evt: BillingEvent,
  source: SubscriptionSource,
  now = new Date(),
  invoices: InvoiceProvider | null = getInvoiceProvider(),
): Promise<"done" | "duplicate"> {
  if (await db.stripeEvent.findUnique({ where: { id: evt.id } })) return "duplicate";

  switch (evt.type) {
    case "checkout.session.completed":
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      if (evt.subscriptionId) await syncFromSource(evt.subscriptionId, source, now);
      break;
    }
    case "invoice.paid": {
      const { invoice } = evt;
      if (!invoice.subscriptionId) break;
      const sub = await source.getSubscription(invoice.subscriptionId);
      if (!sub) throw new Error(`subscription ${invoice.subscriptionId} not found`);
      const userId = await syncSubscription(sub, now);
      if (!userId) break;
      // access first, then the invoice (a failure there answers 500, access stays)
      await grantAccess(userId, sub, invoice);
      const doc = await recordBillingDocument({
        userId,
        plan: sub.plan,
        stripeInvoiceId: invoice.id,
        amountPaidHuf: invoice.amountPaidHuf,
        paidAt: invoice.paidAt,
        periodEnd: sub.currentPeriodEnd,
      });
      if (doc && doc.status !== "ISSUED") await issueBillingDocument(doc.stripeInvoiceId, invoices, now);
      break;
    }
    case "invoice.payment_failed": {
      if (!evt.subscriptionId) break;
      const userId = await syncFromSource(evt.subscriptionId, source, now);
      if (userId)
        await notify(userId, {
          type: "BILLING",
          message: "Nem sikerült levonni az előfizetés díját. Ellenőrizd a kártyádat.",
          link: "/app/elofizetes",
          key: `payment-failed:${evt.id}`,
        });
      break;
    }
    case "charge.refunded": {
      // no automatic credit note for now; the operator handles it by hand
      await alertSeller(
        "visszatérítés",
        `Visszatérítés történt a Stripe-ban (${evt.chargeId}, ügyfél: ${evt.customerId ?? "ismeretlen"}, ${formatHuf(evt.amountRefundedHuf)}). A számlát kézzel kell sztornózni a Számlázz.hu-ban.`,
      );
      break;
    }
    case "ignored":
      break;
  }

  await db.stripeEvent.create({ data: { id: evt.id, type: evt.type } }).catch((e: unknown) => {
    // a parallel delivery of the same event finished first: fine
    if (!(e instanceof Error && /Unique constraint|UNIQUE/i.test(e.message))) throw e;
  });
  return "done";
}

async function syncFromSource(subscriptionId: string, source: SubscriptionSource, now: Date) {
  const sub = await source.getSubscription(subscriptionId);
  if (!sub) throw new Error(`subscription ${subscriptionId} not found`);
  return syncSubscription(sub, now);
}

/**
 * Writes the fresh subscription to the database. Returns the user id, or null when the
 * subscription is not (or no longer) the one this user's account follows.
 * Plan changes: a higher plan takes effect at once (if the user has paid access), a lower one
 * waits for the next billing date (pendingPlan), as both are switched without proration.
 */
export async function syncSubscription(sub: SubSnapshot, now = new Date()): Promise<string | null> {
  if (!sub.userId) {
    console.warn(`[billing] subscription ${sub.id} has no userId metadata, skipped`);
    return null;
  }
  const user = await db.user.findUnique({ where: { id: sub.userId } });
  if (!user) return null;
  const existing = await db.subscription.findUnique({ where: { userId: user.id } });
  if (existing?.stripeSubscriptionId && existing.stripeSubscriptionId !== sub.id) {
    const oldLive = LIVE_STATUSES.has(existing.status);
    if (oldLive && LIVE_STATUSES.has(sub.status)) {
      await alertSeller(
        "két élő előfizetés",
        `Egy felhasználónak két élő előfizetése van (${user.id}): ${existing.stripeSubscriptionId} és ${sub.id}. Az utóbbit kézzel kell lemondani és visszatéríteni.`,
      );
      return null;
    }
    // a late event about an old, ended subscription: the account follows the newer one
    if (!LIVE_STATUSES.has(sub.status)) return null;
  }

  const userPlan = user.plan as PlanId;
  const paidAccess = !!user.subscriptionEndsAt && user.subscriptionEndsAt > now;
  let newUserPlan = userPlan;
  let pendingPlan: PlanId | null;
  if (sub.plan === userPlan) pendingPlan = null;
  else if (planRank(sub.plan) > planRank(userPlan)) {
    if (paidAccess) newUserPlan = sub.plan;
    pendingPlan = null;
  } else pendingPlan = sub.plan;

  const data = {
    stripeCustomerId: sub.customerId,
    stripeSubscriptionId: sub.id,
    plan: sub.plan,
    pendingPlan,
    status: sub.status,
    currentPeriodEnd: sub.currentPeriodEnd,
    cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
  };
  await db.subscription.upsert({ where: { userId: user.id }, create: { userId: user.id, ...data }, update: data });
  if (newUserPlan !== userPlan) await db.user.update({ where: { id: user.id }, data: { plan: newUserPlan } });
  return user.id;
}

/** A paid invoice: access until the end of the subscription's current period. */
async function grantAccess(userId: string, sub: SubSnapshot, invoice: InvoiceSnapshot) {
  const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
  const prevEnd = user.subscriptionEndsAt;
  const newPeriod = !prevEnd || sub.currentPeriodEnd > prevEnd;
  await db.user.update({
    where: { id: userId },
    data: {
      subscriptionStatus: "ACTIVE",
      subscriptionEndsAt: newPeriod ? sub.currentPeriodEnd : prevEnd,
      // a new period starts with the subscription's current plan (this is where a downgrade lands);
      // a replayed old invoice does not touch the plan
      ...(newPeriod ? { plan: sub.plan } : {}),
    },
  });
  if (newPeriod) await db.subscription.update({ where: { userId }, data: { pendingPlan: null } });
  console.log(`[billing] invoice ${invoice.id} paid (${invoice.amountPaidHuf} Ft), access until ${sub.currentPeriodEnd.toISOString()}`);
}
