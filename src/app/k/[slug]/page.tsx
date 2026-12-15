import type { Metadata } from "next";
import { LegalLinks } from "@/components/legal";
import { getCurrentUser } from "@/lib/auth";
import { logoUrl } from "@/lib/logo";
import { turnstileSiteKey } from "@/lib/turnstile";
import { TEMPLATES } from "@/lib/calculator/templates";
import { leadIntake, loadPublicCalculator } from "@/lib/calculator/public";
import { CalculatorForm } from "./calculator-form";

export const metadata: Metadata = {
  title: "Árkalkulátor",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

export default async function PublicCalculatorPage({ params, searchParams }: PageProps<"/k/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const pc = await loadPublicCalculator(slug);
  const viewer = sp.elonezet === "1" ? await getCurrentUser() : null;
  const preview = !!pc && viewer?.id === pc.owner.id;

  if (!pc || (pc.status !== "OK" && !preview)) {
    const phone = pc?.owner.phone;
    const name = pc ? pc.owner.companyName || pc.owner.name : null;
    return (
      <main className="mx-auto w-full max-w-xl flex-1 space-y-4 px-4 py-10">
        <section className="card space-y-3 text-center" role="status">
          <h1 className="text-xl font-bold">{pc ? "Ez a kalkulátor most szünetel" : "Ez a kalkulátor nem található"}</h1>
          <p className="text-ink-700">
            {pc
              ? `Elnézést kérünk, ${name} árkalkulátora most nem érhető el.`
              : "Lehet, hogy elírták a linket, vagy a szakember már nem használja."}
            {phone ? " Kérjük, hívja telefonon, szívesen segít." : ""}
          </p>
          {phone && (
            <a href={telHref(phone)} className="btn-primary w-full">
              Hívás: {phone}
            </a>
          )}
        </section>
        <LegalLinks className="justify-center text-xs" />
      </main>
    );
  }

  const t = TEMPLATES[pc.trade];
  const sellerName = pc.owner.companyName || pc.owner.name;
  const logo = logoUrl(pc.owner.logoKey);
  const intake = leadIntake(pc.owner.email);

  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 pt-4 pb-44">
      {preview && pc.status !== "OK" && (
        <p className="mb-3 rounded-xl bg-amber-100 px-4 py-3 text-sm font-semibold text-amber-900" role="status">
          Előnézet: az ügyfeleid most még nem látják ezt az oldalt (a kalkulátor nincs bekapcsolva vagy az árak nincsenek jóváhagyva).
        </p>
      )}
      <header className="card flex items-center gap-3">
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt={`${sellerName} logója`} className="h-12 w-12 shrink-0 rounded-lg object-contain" />
        ) : null}
        <p className="min-w-0 flex-1 truncate text-lg font-bold">{sellerName}</p>
        {pc.owner.phone && (
          <a href={telHref(pc.owner.phone)} className="btn-secondary shrink-0 px-4">
            Hívás
          </a>
        )}
      </header>

      <CalculatorForm
        slug={slug}
        trade={pc.trade}
        prices={pc.prices}
        vatRate={pc.vatRate}
        sellerName={sellerName}
        sellerPhone={pc.owner.phone}
        heading={t.heading}
        includes={t.includes}
        intake={preview ? "PREVIEW" : intake}
        turnstileSiteKey={turnstileSiteKey()}
      />

      <p className="pt-6 text-center text-xs text-ink-500">Készült a SzakiAjánlat alkalmazással.</p>
      <LegalLinks className="justify-center text-xs" />
    </main>
  );
}
