import type { Metadata } from "next";
import Link from "next/link";
import { LegalLinks } from "@/components/legal";
import { BetaBadge } from "@/components/beta-badge";
import { Logo } from "@/components/logo";
import { PlusIcon } from "@/components/icons";
import { PLANS } from "@/lib/plans";
import { formatHuf } from "@/lib/format";
import { LandingSheet } from "./landing-sheet";
import { LandingBlocks } from "./landing-blocks";

export const metadata: Metadata = {
  title: { absolute: "SzakiAjánlat: árajánlat szakiknak" },
  description: "Bemondod a munkát, kész az árajánlat. A te áraiddal számol, az ügyfél linken kapja meg, és ott el is fogadja.",
};

const FAQ = [
  ["Kell telepíteni?", "Nem, böngészőben fut. A telefon kezdőképernyőjére is kiteheted."],
  ["Honnan tudja az áraimat?", "Az árlistádból. Egyszer beállítod, utána abból dolgozik."],
  ["Mi lesz a béta után?", "Írunk, mielőtt fizetős lesz. Ha nem kéred, nem kell tenned semmit."],
];

const wrap = "mx-auto w-[min(100%-32px,1200px)] md:w-[min(100%-64px,1200px)]";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-white">
      <header className="sticky top-0 z-40 bg-white">
        <div className={`${wrap} flex h-16 items-center justify-between gap-3 md:h-[76px]`}>
          <Logo>
            <BetaBadge />
          </Logo>
          <nav className="flex items-center gap-1.5" aria-label="Fiók">
            <Link href="/belepes" className="flex min-h-11 items-center rounded-xl px-3 font-semibold transition-colors duration-150 hover:bg-field">
              Belépés
            </Link>
            <Link href="/regisztracio" className="btn-dark hidden min-h-11 px-4 text-[15px] sm:inline-flex">
              Regisztráció
            </Link>
          </nav>
        </div>
      </header>

      <section className={`${wrap} grid items-center gap-10 pt-6 md:pt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.02fr)] lg:gap-14 lg:pt-16`}>
        <div className="lg:pb-16">
          <h1 className="display text-[44px] sm:text-[58px] lg:text-[76px]">Bemondod a munkát, kész az árajánlat.</h1>
          <p className="mt-5 max-w-[32ch] text-[19px] leading-snug text-ink-700 md:mt-6 md:text-[21px]">
            A te áraiddal számol. Az ügyfél linken kapja meg, és ott el is fogadja.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-3 gap-y-2 md:mt-9">
            <Link href="/regisztracio" className="btn-dark min-h-14 px-7 text-[17px]">
              Regisztráció
            </Link>
            <Link href="/belepes?demo=1" className="flex min-h-14 items-center rounded-xl px-4 font-semibold transition-colors duration-150 hover:bg-field">
              Demó
            </Link>
          </div>
          <p className="mt-3 text-[15px] text-ink-500">A béta ingyenes.</p>
        </div>
        <LandingSheet />
      </section>

      <main className={`${wrap} pt-28 md:pt-36`}>
        <h2 className="display mb-6 text-[38px] md:mb-9 md:text-[58px]">Amit tud</h2>
        <LandingBlocks />

        <section id="arak" className="panel-dark mt-4 grid items-end gap-x-12 gap-y-6 overflow-hidden rounded-[28px] p-7 md:mt-24 md:grid-cols-[auto_minmax(0,1fr)] md:p-14">
          <h2 className="sr-only">Ár</h2>
          <p className="display text-[112px] leading-[0.8] whitespace-nowrap sm:text-[150px] lg:text-[210px]">0 Ft</p>
          <div className="max-w-[36ch] md:pb-3">
            <p className="text-[19px] leading-snug text-white/80">
              a béta végéig. Utána várhatóan havi {formatHuf(PLANS.BASIC.netHuf)} + áfa. Előre szólunk, és magától semmi nem vonódik le.
            </p>
            <Link href="/regisztracio" className="btn-primary mt-6 min-h-14 px-7 text-[17px]">
              Regisztráció
            </Link>
          </div>
        </section>

        <section className="mt-20 grid gap-6 md:mt-28 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.6fr)]">
          <h2 className="display text-[38px] md:text-[58px]">Kérdések</h2>
          <div>
            {FAQ.map(([q, a], k) => (
              <details key={q} open={k === 0} className="group border-t border-line last:border-b">
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                  {q}
                  <PlusIcon className="h-6 w-6 shrink-0 transition-transform duration-200 ease-out group-open:rotate-45" />
                </summary>
                <p className="max-w-[60ch] pb-5 text-ink-700">{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className={`${wrap} mt-20 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-6 pb-16 text-[15px] text-ink-500`}>
        <span className="font-semibold text-ink-900">SzakiAjánlat</span>
        <LegalLinks />
      </footer>
    </div>
  );
}
