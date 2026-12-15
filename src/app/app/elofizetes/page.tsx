import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import {
  SUBSCRIPTION_LABELS,
  subscriptionState,
} from "@/lib/subscription";
import { getPaymentProvider } from "@/lib/payments";
import { PLANS } from "@/lib/plans";
import { formatDate, formatHuf } from "@/lib/format";
import { SubmitButton } from "@/components/ui";
import { BackLink } from "@/components/back-link";
import { startCheckout } from "./actions";

export const metadata: Metadata = { title: "Előfizetés" };

export default async function SubscriptionPage({
  searchParams,
}: PageProps<"/app/elofizetes">) {
  const user = await requireUser();
  const sp = await searchParams;
  const s = subscriptionState(user);
  const provider = getPaymentProvider();
  const tone = s.status === "EXPIRED" ? "text-bad" : s.status === "TRIAL" ? "text-brand-700" : "text-ok";

  return (
    <div className="space-y-6">
      <BackLink href="/app/profil" label="Profil" />
      <h1 className="text-3xl">Előfizetés</h1>

      {sp.siker === "1" && s.status === "ACTIVE" && (
        <p role="status" className="status-ok">
          Köszönjük! Az előfizetésed aktív. Lejárat: {formatDate(s.endsAt)}
        </p>
      )}

      <section className="space-y-1 border-t-[3px] border-ink-900 pt-3">
        <p className={`text-2xl font-bold ${tone}`}>{SUBSCRIPTION_LABELS[s.status]}</p>
        {s.status === "TRIAL" && (
          <p>
            Még {s.daysLeft} nap próba (lejárat: {formatDate(s.endsAt)}).
          </p>
        )}
        {s.status === "BETA" && <p>A béta ingyenes. Szólunk, mielőtt fizetős lesz.</p>}
        {s.status === "ACTIVE" && <p>Lejárat: {formatDate(s.endsAt)}</p>}
        {s.status === "EXPIRED" && (
          <p>Lejárt: {formatDate(s.endsAt)}. A régi ajánlataidat látod, újhoz előfizetés kell.</p>
        )}
      </section>

      {s.status !== "BETA" && (
        <section className="space-y-4 border-t border-line pt-4">
          <p className="flex items-baseline gap-2">
            <span className="big">{formatHuf(PLANS.BASIC.netHuf)}</span>
            <span className="text-ink-500">/ 30 nap + áfa</span>
          </p>
          <p className="text-ink-500">Korlátlan ajánlat és PDF. Nincs hűségidő.</p>
          <form action={startCheckout}>
            <SubmitButton className="btn-primary w-full" pendingText="Átirányítás…">
              {s.status === "ACTIVE" ? "Meghosszabbítás 30 nappal" : "Előfizetek"}
            </SubmitButton>
          </form>
          {provider.isTest && <p className="text-sm text-ink-500">Teszt mód: nem terhel kártyát.</p>}
        </section>
      )}
    </div>
  );
}
