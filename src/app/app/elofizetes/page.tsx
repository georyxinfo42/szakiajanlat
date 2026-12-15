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
import { CheckIcon } from "@/components/icons";
import { startCheckout } from "./actions";

export const metadata: Metadata = { title: "Előfizetés" };

export default async function SubscriptionPage({
  searchParams,
}: PageProps<"/app/elofizetes">) {
  const user = await requireUser();
  const sp = await searchParams;
  const s = subscriptionState(user);
  const provider = getPaymentProvider();
  const tone =
    s.status === "EXPIRED"
      ? "border-red-200 bg-red-50"
      : s.status === "TRIAL"
        ? "border-amber-200 bg-amber-50"
        : "border-green-200 bg-green-50";

  return (
    <div className="space-y-4">
      <BackLink href="/app/profil" label="Profil" />
      <h1 className="text-2xl font-bold">Előfizetés</h1>

      {sp.siker === "1" && s.status === "ACTIVE" && (
        <p
          role="status"
          className="rounded-xl bg-green-50 px-4 py-3 text-green-800"
        >
          Köszönjük! Az előfizetésed aktív. Lejárat: {formatDate(s.endsAt)}
        </p>
      )}

      <section className={`card space-y-1 ${tone}`}>
        <p className="text-sm font-semibold text-ink-700 uppercase">
          Jelenlegi állapot
        </p>
        <p className="text-2xl font-bold">{SUBSCRIPTION_LABELS[s.status]}</p>
        {s.status === "TRIAL" && (
          <p>
            Még <strong>{s.daysLeft} nap</strong> ingyenes próba (lejárat:{" "}
            {formatDate(s.endsAt)}).
          </p>
        )}
        {s.status === "BETA" && (
          <p>
            A nyilvános béta alatt minden funkció <strong>ingyenes</strong>,
            bankkártya nélkül. Mielőtt fizetőssé válna, előre szólunk, és semmit
            nem vonunk le automatikusan.
          </p>
        )}
        {s.status === "ACTIVE" && <p>Lejárat: {formatDate(s.endsAt)}</p>}
        {s.status === "EXPIRED" && (
          <p>
            Lejárt: {formatDate(s.endsAt)}. A meglévő ajánlataidat látod, de új
            ajánlatot csak előfizetéssel készíthetsz.
          </p>
        )}
      </section>

      {s.status !== "BETA" && (
        <section className="card space-y-4">
          <p className="flex items-baseline gap-2">
            <span className="text-4xl font-extrabold">
              {formatHuf(PLANS.BASIC.netHuf)}
            </span>
            <span className="text-ink-500">/ 30 nap + ÁFA</span>
          </p>
          <ul className="space-y-2">
            {[
              "Korlátlan árajánlat és PDF",
              "Diktálás, ügyfél-link, értesítések",
              "Nincs hűségidő",
            ].map((f) => (
              <li key={f} className="flex gap-2">
                <CheckIcon className="h-5 w-5 text-green-700" /> {f}
              </li>
            ))}
          </ul>
          <form action={startCheckout}>
            <SubmitButton
              className="btn-primary w-full text-lg"
              pendingText="Átirányítás…"
            >
              {s.status === "ACTIVE"
                ? "Meghosszabbítás 30 nappal"
                : "Előfizetek"}
            </SubmitButton>
          </form>
          {provider.isTest && (
            <p className="rounded-xl bg-slate-100 px-4 py-3 text-sm text-ink-700">
              Fejlesztői mód: a „{provider.name}” nem terhel kártyát, azonnal
              aktiválja a 30 napot. Éles fizetési szolgáltató a{" "}
              <code>PaymentProvider</code> felületen keresztül köthető be.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
