// Stripe counts HUF in two decimals (fillér), even though cards are charged whole forints:
// 4 990 Ft is unit_amount 499000. This is the ONLY place that converts.

/** Whole forints to Stripe's minor units. */
export function hufToStripe(huf: number): number {
  if (!Number.isInteger(huf) || huf < 0) throw new Error(`whole, non-negative forints expected: ${huf}`);
  return huf * 100;
}

/** Stripe's minor units to whole forints (rounded; HUF charges are always whole forints). */
export function stripeToHuf(amount: number): number {
  return Math.round(amount / 100);
}
