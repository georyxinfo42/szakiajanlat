import "server-only";
import type { PlanId } from "./plans";
import { makeStripe, stripeConfigured, StripeProvider } from "./billing/stripe";
import { TestPaymentProvider } from "./billing/test-provider";

/**
 * Payment provider. Stripe when STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET are set; without them
 * the test provider in development (no money moves, see billing/test-provider.ts) and nothing in
 * production: there the subscription page says online payment is not available yet.
 */
export interface PaymentProvider {
  readonly isTest: boolean;
  /** hosted checkout page for a new subscription */
  checkoutUrl(a: { userId: string; email: string; plan: PlanId; successUrl: string; cancelUrl: string }): Promise<string>;
  /** card change, cancellation, invoice history */
  portalUrl(a: { userId: string; returnUrl: string }): Promise<string>;
  changePlan(a: { userId: string; plan: PlanId }): Promise<void>;
}

type Env = Record<string, string | undefined>;

export function getPaymentProvider(env: Env = process.env): PaymentProvider | null {
  if (stripeConfigured(env)) return new StripeProvider(makeStripe(env.STRIPE_SECRET_KEY!));
  if (env.NODE_ENV !== "production") return new TestPaymentProvider();
  return null;
}
