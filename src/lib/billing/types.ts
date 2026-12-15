import type { PlanId } from "../plans";

/** The parts of a Stripe subscription the app needs, freshly read from Stripe (or the test provider). */
export type SubSnapshot = {
  id: string;
  customerId: string;
  /** our own user id from the subscription metadata (never matched by e-mail) */
  userId: string | null;
  plan: PlanId;
  /** Stripe status: incomplete | active | past_due | unpaid | canceled | incomplete_expired | trialing | paused */
  status: string;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
};

export type InvoiceSnapshot = {
  id: string;
  subscriptionId: string | null;
  /** what was actually charged, whole Ft */
  amountPaidHuf: number;
  paidAt: Date;
};

/** A webhook event reduced to what the handlers use. */
export type BillingEvent =
  | { id: string; type: "checkout.session.completed"; subscriptionId: string | null }
  | { id: string; type: "customer.subscription.updated" | "customer.subscription.deleted"; subscriptionId: string }
  | { id: string; type: "invoice.paid"; invoice: InvoiceSnapshot }
  | { id: string; type: "invoice.payment_failed"; subscriptionId: string | null }
  | { id: string; type: "charge.refunded"; chargeId: string; amountRefundedHuf: number; customerId: string | null }
  | { id: string; type: "ignored" };

/** Where the handlers read the fresh state from: Stripe in live mode, the database in test mode. */
export interface SubscriptionSource {
  getSubscription(id: string): Promise<SubSnapshot | null>;
}

/** Stripe statuses that count as "already subscribed" (a second checkout opens the portal instead). */
export const LIVE_STATUSES = new Set(["active", "trialing", "past_due", "unpaid", "paused"]);
