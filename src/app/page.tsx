import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import { LegalLinks } from "@/components/legal";
import { BetaBadge } from "@/components/beta-badge";
import { LogoMark } from "@/components/logo";
import { PLANS } from "@/lib/plans";
import { formatHuf } from "@/lib/format";
import { CalcDemo, HeroDemo, Steps } from "./landing-client";
import "./landing.css";

export const metadata: Metadata = {
  title: { absolute: "SzakiAjánlat: árajánlat szakiknak" },
  description: "Bemondod a munkát, kész az árajánlat. A te áraiddal számol, az ügyfél linken kapja meg, és ott el is fogadja.",
};

const TRADES = ["Burkoló", "festő", "villanyszerelő", "vízszerelő", "gipszkartonos", "kőműves", "autószerelő", "tetőfedő", "ács", "kertész", "klímaszerelő"];

const FAQ = [
  ["Kell telepíteni?", "Nem, böngészőben fut. A telefon kezdőképernyőjére is kiteheted."],
  ["Honnan tudja az áraimat?", "Az árlistádból. Egyszer beállítod, utána abból dolgozik."],
  ["Mi lesz a béta után?", "Írunk, mielőtt fizetős lesz. Ha nem kéred, nem kell tenned semmit."],
];

/** The public landing page, after FOOLDAL-MINTA-3.html (styles in landing.css). */
export default function Home() {
  return (
    <div className="lnd flex-1">
      <div className="hero">
        <div className="w">
          <header>
            <span className="lg">
              <LogoMark />
            </span>
            SzakiAjánlat <BetaBadge />
            <Link href="/belepes">Belépés</Link>
          </header>
          <div className="hg">
            <div>
              <h1>Bemondod a munkát, kész az árajánlat.</h1>
              <p className="ld">A te áraiddal számol. Az ügyfél linken kapja meg, és ott el is fogadja.</p>
              <div className="cta">
                <Link className="b" href="/regisztracio">
                  Kipróbálom ingyen
                </Link>
                <a className="b" href="#lepes">
                  Hogy működik?
                </a>
              </div>
              <Link className="dm" href="/belepes?demo=1">
                Demó
              </Link>
            </div>
            <HeroDemo />
          </div>
        </div>
      </div>

      <Steps />

      <section className="ca">
        <div className="w">
          <div>
            <h2>Kevesebb fölösleges felmérés</h2>
            <p className="m">Kapsz egy saját linket. Az ügyfél előre látja, kb. mennyibe kerül, és visszahívást kér.</p>
          </div>
          <CalcDemo />
        </div>
      </section>

      <section className="w tr">
        <h2>Kész árlista 11 szakmához</h2>
        <p>
          {TRADES.map((x, i) => (
            <Fragment key={x}>
              {i > 0 && ", "}
              <span>{x}</span>
            </Fragment>
          ))}
        </p>
      </section>

      <section className="w ar" id="ar">
        <p className="num">0 Ft</p>
        <div>
          <p>
            a béta végéig. Utána várhatóan havi {formatHuf(PLANS.BASIC.netHuf)} + áfa. Előre szólunk, és magától semmi nem vonódik le.
          </p>
          <Link className="b" href="/regisztracio">
            Regisztráció
          </Link>
        </div>
      </section>

      <section className="w fq">
        <h2>Kérdések</h2>
        <div>
          {FAQ.map(([q, a], i) => (
            <details key={q} open={i === 0}>
              <summary>
                {q}
                <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 5v14M5 12h14" />
                </svg>
              </summary>
              <p className="m">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <footer>
        <div className="w">
          <b>SzakiAjánlat</b>
          <LegalLinks />
        </div>
      </footer>
    </div>
  );
}
