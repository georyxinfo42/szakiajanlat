import "server-only";
import { db } from "./db";
import { extendSubscription } from "./subscription";
import { PLANS } from "./plans";

/**
 * Payment provider interface. A real provider (e.g. Barion, SimplePay, Stripe) would return a hosted
 * checkout URL and activate the subscription from its webhook via `activateSubscription`.
 */
export interface PaymentProvider {
  readonly name: string;
  readonly isTest: boolean;
  createCheckout(args: { userId: string; amountHuf: number; returnUrl: string }): Promise<{ redirectUrl: string }>;
}

export async function activateSubscription(userId: string, now: Date = new Date()) {
  const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
  const subscriptionEndsAt = extendSubscription(user.subscriptionEndsAt, now);
  return db.user.update({ where: { id: userId }, data: { subscriptionStatus: "ACTIVE", subscriptionEndsAt } });
}

/** Development/demo provider: no money moves, the period is activated immediately. */
class TestPaymentProvider implements PaymentProvider {
  readonly name = "Teszt fizetés";
  readonly isTest = true;
  async createCheckout(args: { userId: string; amountHuf: number; returnUrl: string }) {
    console.log(`[payments:test] ${args.amountHuf} Ft: előfizetés aktiválva (teszt, nincs valódi terhelés)`);
    await activateSubscription(args.userId);
    return { redirectUrl: args.returnUrl };
  }
}

export function getPaymentProvider(): PaymentProvider {
  return new TestPaymentProvider();
}

export const PRICE_HUF = PLANS.BASIC.netHuf;
