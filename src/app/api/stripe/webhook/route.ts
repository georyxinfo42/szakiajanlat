import { makeStripe, stripeConfigured, StripeSource, toBillingEvent, verifyStripeEvent } from "@/lib/billing/stripe";
import { processBillingEvent } from "@/lib/billing/sync";

/**
 * Stripe webhook. Events: checkout.session.completed, invoice.paid, invoice.payment_failed,
 * customer.subscription.updated, customer.subscription.deleted, charge.refunded.
 * 400: bad signature. 500: processing failed, Stripe retries (the event is recorded only on success).
 */
export async function POST(req: Request) {
  if (!stripeConfigured()) return new Response("Not found", { status: 404 });
  const stripe = makeStripe(process.env.STRIPE_SECRET_KEY!);
  const raw = await req.text();
  let event;
  try {
    event = await verifyStripeEvent(stripe, raw, req.headers.get("stripe-signature") ?? "", process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return new Response("Bad signature", { status: 400 });
  }
  try {
    const result = await processBillingEvent(toBillingEvent(event), new StripeSource(stripe));
    return Response.json({ received: true, result });
  } catch (e) {
    console.error(`[stripe:webhook] ${event.type} ${event.id} failed`, e);
    return new Response("Processing failed", { status: 500 });
  }
}
