import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getPaymentProvider } from "@/lib/payments";
import { formatDate } from "@/lib/format";
import { LIVE_STATUSES } from "@/lib/billing/types";
import { BackLink } from "@/components/back-link";
import { SubmitButton } from "@/components/ui";
import { testTool } from "../actions";

export const metadata: Metadata = { title: "Teszt portál" };

/** Stands in for the Stripe Customer Portal while there is no Stripe key (development only). */
export default async function TestPortalPage() {
  if (process.env.NODE_ENV === "production" || !getPaymentProvider()?.isTest) notFound();
  const user = await requireUser();
  const sub = await db.subscription.findUnique({ where: { userId: user.id } });
  const live = !!sub?.stripeSubscriptionId && LIVE_STATUSES.has(sub.status);
  return (
    <div className="space-y-6">
      <BackLink href="/app/elofizetes" label="Előfizetés" />
      <h1 className="page-title">Teszt portál</h1>
      <p className="text-ink-500">Élesben itt a Stripe oldala nyílik meg: kártyacsere, lemondás, Stripe-számlák.</p>
      {!live || !sub ? (
        <p>Nincs élő előfizetés.</p>
      ) : (
        <form action={testTool}>
          <input type="hidden" name="tool" value={sub.cancelAtPeriodEnd ? "resume" : "cancel"} />
          <SubmitButton className={sub.cancelAtPeriodEnd ? "btn-secondary w-full sm:w-auto" : "btn-danger w-full sm:w-auto"} pendingText="Mentés…">
            {sub.cancelAtPeriodEnd ? "Lemondás visszavonása" : `Lemondás ${formatDate(sub.currentPeriodEnd)} hatállyal`}
          </SubmitButton>
        </form>
      )}
    </div>
  );
}
