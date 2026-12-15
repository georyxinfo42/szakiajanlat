import type { Metadata } from "next";
import Link from "next/link";
import { LegalLinks } from "@/components/legal";
import { BetaBadge } from "@/components/beta-badge";
import { PLANS } from "@/lib/plans";
import { formatHuf } from "@/lib/format";
import { LandingSheet } from "./landing-sheet";

export const metadata: Metadata = {
  title: { absolute: "SzakiAjánlat: árajánlat szakiknak" },
  description: "Bemondod a munkát, kész az árajánlat. A te áraiddal számol, az ügyfél linken kapja meg, és ott el is fogadja.",
};

const CAN = [
  ["Árlista", "11 szakmához kész tételek. Átírod a saját áraidra."],
  ["Ügyfél-link", "SMS-ben vagy Viberen küldöd. Szólunk, ha megnyitotta vagy elfogadta."],
  ["PDF", "A logóddal, 27% áfával vagy alanyi mentesen."],
  ["Árkalkulátor", "Saját link, ahol az ügyfél maga kap ársávot, és visszahívást kér."],
  ["Autószerelőknek", "Rendszám, kilométer, és jelzés a műszaki lejárta előtt 30 nappal."],
];

const FAQ = [
  ["Kell telepíteni?", "Nem, böngészőben fut. A telefon kezdőképernyőjére is kiteheted."],
  ["Honnan tudja az áraimat?", "Az árlistádból. Egyszer beállítod, utána abból dolgozik."],
  ["Mi lesz a béta után?", "Írunk, mielőtt fizetős lesz. Ha nem kéred, nem kell tenned semmit."],
];

const wrap = "mx-auto w-[min(100%-40px,1080px)]";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-white">
      <header className="bg-brand-600">
        <div className={wrap}>
          <div className="flex items-center justify-between py-3 font-semibold">
            <span className="text-xl font-extrabold tracking-tight [font-stretch:108%]">
              SzakiAjánlat
              <BetaBadge />
            </span>
            <Link href="/belepes" className="btn-ghost">
              Belépés
            </Link>
          </div>
          <div className="grid items-start gap-8.5 pt-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] md:gap-14 md:pt-11">
            <div>
              <h1 className="text-[clamp(38px,5.4vw,60px)] leading-[1.05]">Bemondod a munkát, kész az árajánlat.</h1>
              <p className="mt-4.5 mb-6.5 max-w-[34ch] text-[19px] leading-snug">
                A te áraiddal számol. Az ügyfél linken kapja meg, és ott el is fogadja.
              </p>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                <Link href="/regisztracio" className="btn-dark min-h-13">
                  Regisztráció
                </Link>
                <Link href="/belepes?demo=1" className="btn-ghost min-h-13">
                  Demó
                </Link>
              </div>
              <p className="mt-3.5 text-[15px]">A béta ingyenes.</p>
            </div>
            <LandingSheet />
          </div>
        </div>
      </header>

      <main className={`${wrap} pt-[146px] md:pt-[168px]`}>
        <h2 className="text-3xl">Amit tud</h2>
        <dl className="mt-5">
          {CAN.map(([t, d]) => (
            <div key={t} className="grid gap-x-8 gap-y-1 border-t border-line py-4 md:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)]">
              <dt className="font-bold">{t}</dt>
              <dd>{d}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-18 grid items-end gap-x-8 gap-y-2 border-t-[3px] border-ink-900 pt-6 md:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)]" id="arak">
          <strong className="text-[72px] leading-[0.95] font-[750] tracking-[-0.04em] whitespace-nowrap [font-stretch:108%]">0 Ft</strong>
          <p>
            a béta végéig. Utána várhatóan havi {formatHuf(PLANS.BASIC.netHuf)} + áfa. Előre szólunk, és magától semmi nem vonódik le.
          </p>
        </div>

        <section className="mt-18">
          <h2 className="text-3xl">Kérdések</h2>
          <div className="mt-4.5">
            {FAQ.map(([q, a], k) => (
              <details key={q} open={k === 0} className="border-t border-line">
                <summary className="min-h-14 cursor-pointer py-3.75 font-semibold">{q}</summary>
                <p className="max-w-[60ch] pb-4.5">{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className={`${wrap} mt-16 flex flex-wrap items-baseline gap-x-5.5 gap-y-1.5 border-t border-line pt-5.5 pb-16 text-[15px] text-ink-500`}>
        <span>SzakiAjánlat</span>
        <LegalLinks />
      </footer>
    </div>
  );
}
