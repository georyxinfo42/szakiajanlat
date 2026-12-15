import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { SUBSCRIPTION_LABELS, subscriptionState } from "@/lib/subscription";
import { getPaymentProvider } from "@/lib/payments";
import { PLAN_IDS, PLANS, planGrossHuf, planRank, isPlanId, type PlanId } from "@/lib/plans";
import { formatDate, formatHuf } from "@/lib/format";
import { db } from "@/lib/db";
import { LIVE_STATUSES } from "@/lib/billing/types";
import { SubmitButton } from "@/components/ui";
import { BackLink } from "@/components/back-link";
import { changePlan, openPortal, testTool } from "./actions";
import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = { title: "Előfizetés" };

const INVOICE_STATUS: Record<string, { text: string; cls: string }> = {
  ISSUED: { text: "Kiállítva", cls: "status-ok" },
  FAILED: { text: "Késik", cls: "status-bad" },
  PENDING: { text: "Készül", cls: "text-ink-500" },
  ISSUING: { text: "Készül", cls: "text-ink-500" },
};

export default async function SubscriptionPage({ searchParams }: PageProps<"/app/elofizetes">) {
  const user = await requireUser();
  const sp = await searchParams;
  const s = subscriptionState(user);
  const provider = getPaymentProvider();
  const [sub, profile, docs] = await Promise.all([
    db.subscription.findUnique({ where: { userId: user.id } }),
    db.billingProfile.findUnique({ where: { userId: user.id } }),
    db.billingDocument.findMany({ where: { userId: user.id }, orderBy: { paidAt: "desc" }, take: 24 }),
  ]);
  const live = !!sub?.stripeSubscriptionId && LIVE_STATUSES.has(sub.status);
  const userPlan: PlanId = isPlanId(user.plan) ? user.plan : "BASIC";
  const tone = s.status === "EXPIRED" ? "text-bad" : s.status === "TRIAL" ? "text-brand-700" : "text-ok";

  return (
    <div className="space-y-8">
      <BackLink href="/app/profil" label="Beállítások" />
      <h1 className="page-title">Előfizetés</h1>

      {sp.siker === "1" &&
        (s.status === "ACTIVE" ? (
          <p role="status" className="status-ok">
            Köszönjük, az előfizetésed él.
          </p>
        ) : (
          <p role="status">Ha a fizetés sikerült, perceken belül itt látod.</p>
        ))}

      <section className="panel panel-pad space-y-3">
        <p className={`display text-[32px] md:text-[40px] ${tone}`}>{SUBSCRIPTION_LABELS[s.status]}</p>
        {s.status === "TRIAL" && (
          <p>
            Még {s.daysLeft} nap próba (lejárat: {formatDate(s.endsAt)}).
          </p>
        )}
        {s.status === "BETA" && <p>A béta ingyenes. Szólunk, mielőtt fizetős lesz.</p>}
        {s.status === "ACTIVE" && !live && <p>Hozzáférés eddig: {formatDate(s.endsAt)}</p>}
        {s.status === "EXPIRED" && <p>Lejárt: {formatDate(s.endsAt)}. A régi ajánlataidat látod, újhoz előfizetés kell.</p>}
      </section>

      {s.status !== "BETA" && live && sub && (
        <>
          <section>
            <div className="rows">
              <div className="row">
                <span>Csomag</span>
                <span className="font-semibold">{PLANS[userPlan].name}</span>
              </div>
              {sub.pendingPlan && isPlanId(sub.pendingPlan) && (
                <div className="row">
                  <span>{formatDate(sub.currentPeriodEnd)} után</span>
                  <span className="font-semibold">{PLANS[sub.pendingPlan].name}</span>
                </div>
              )}
              {sub.status === "past_due" || sub.status === "unpaid" ? (
                <div className="row">
                  <span>Terhelés</span>
                  <span className="status-bad">Nem sikerült</span>
                </div>
              ) : sub.cancelAtPeriodEnd ? (
                <div className="row">
                  <span>Lemondva, hozzáférés eddig</span>
                  <span className="font-semibold tabular-nums">{formatDate(sub.currentPeriodEnd)}</span>
                </div>
              ) : (
                <div className="row">
                  <span>Következő terhelés, {formatDate(sub.currentPeriodEnd)}</span>
                  <span className="font-semibold tabular-nums whitespace-nowrap">{isPlanId(sub.plan) ? formatHuf(planGrossHuf(sub.plan)) : ""}</span>
                </div>
              )}
            </div>
            {(sub.status === "past_due" || sub.status === "unpaid") && (
              <p className="mt-2">Frissítsd a kártyádat, különben a hozzáférés {formatDate(sub.currentPeriodEnd)} után megszűnik.</p>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="section-title">Csomagváltás</h2>
            {PLAN_IDS.filter((p) => p !== (isPlanId(sub.plan) ? sub.plan : userPlan)).map((p) => {
              const up = planRank(p) > planRank(userPlan);
              const keep = p === userPlan; // takes back a pending downgrade
              return (
                <form key={p} action={changePlan} className="space-y-2">
                  <input type="hidden" name="plan" value={p} />
                  <p className="text-ink-500">
                    {keep
                      ? `A ${PLANS[p].name} csomag marad, a váltás elmarad.`
                      : up
                      ? `Azonnal él, a ${formatHuf(planGrossHuf(p))} havidíj a következő fordulónaptól jön.`
                      : `A következő fordulónaptól él, havi ${formatHuf(planGrossHuf(p))}.`}
                  </p>
                  <SubmitButton className="btn-secondary w-full sm:w-auto" pendingText="Váltás…">
                    {keep ? `Maradok: ${PLANS[p].name}` : `Váltás: ${PLANS[p].name}`}
                  </SubmitButton>
                </form>
              );
            })}
          </section>

          <section className="space-y-3">
            <h2 className="section-title">Kártya és lemondás</h2>
            <form action={openPortal}>
              <SubmitButton className="btn-secondary w-full sm:w-auto" pendingText="Megnyitás…">
                {provider?.isTest ? "Teszt portál megnyitása" : "Kártya, lemondás, Stripe-számlák"}
              </SubmitButton>
            </form>
          </section>
        </>
      )}

      {s.status !== "BETA" && !live && provider && (
        <section>
          <CheckoutForm
            isTest={provider.isTest}
            plans={PLAN_IDS.map((p) => ({
              id: p,
              name: PLANS[p].name,
              gross: `${formatHuf(planGrossHuf(p))} / hó`,
              features: PLANS[p].features.join(", "),
            }))}
            defaults={{
              name: profile?.name ?? (user.companyName || user.name),
              postalCode: profile?.postalCode ?? "",
              city: profile?.city ?? "",
              address: profile?.address ?? user.address,
              taxNumber: profile?.taxNumber ?? user.taxNumber,
              email: profile?.email ?? user.email,
            }}
          />
        </section>
      )}
      {s.status !== "BETA" && !live && !provider && <p className="notice">Az online fizetés még nem érhető el.</p>}

      {docs.length > 0 && (
        <section className="space-y-2">
          <h2 className="section-title">Számlák</h2>
          <div className="rows">
            {docs.map((d) => {
              const st = INVOICE_STATUS[d.status] ?? INVOICE_STATUS.PENDING;
              return (
                <div key={d.id} className="row">
                  <span>
                    {formatDate(d.paidAt)} <span className="text-ink-500">{d.invoiceNumber ?? ""}</span>{" "}
                    <span className={st.cls}>{st.text}</span>
                  </span>
                  <span className="font-semibold tabular-nums whitespace-nowrap">{formatHuf(d.grossHuf)}</span>
                </div>
              );
            })}
          </div>
          <p className="text-sm text-ink-500">A számlát e-mailben is megkapod.</p>
        </section>
      )}

      {s.status !== "BETA" && live && provider?.isTest && process.env.NODE_ENV !== "production" && (
        <section className="panel panel-pad space-y-2">
          <h2 className="section-title">Teszt eszközök</h2>
          <p className="text-sm text-ink-500">Csak a gépeden látszik. A Stripe eseményeit játssza el.</p>
          <div className="flex flex-wrap gap-x-5">
            {(
              [
                ["renew", "Fordulónap most"],
                ["fail", "Sikertelen terhelés"],
                ["expire", "Lejárat most"],
              ] as const
            ).map(([tool, label]) => (
              <form key={tool} action={testTool}>
                <input type="hidden" name="tool" value={tool} />
                <button className="btn-ghost">{label}</button>
              </form>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
