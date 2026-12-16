import type { Metadata } from "next";
import Link from "next/link";
import { LegalLinks } from "@/components/legal";
import { BetaBadge } from "@/components/beta-badge";
import { LogoMark } from "@/components/logo";
import { PLANS } from "@/lib/plans";
import { formatHuf } from "@/lib/format";
import { PhoneDemo } from "@/components/phone-demo";
import { Mark } from "@/components/panels";
import { TRADE_MARKS } from "@/lib/marks";
import { CalcDemo } from "./landing-client";
import "./landing.css";

export const metadata: Metadata = {
  title: { absolute: "SzakiAjánlat: árajánlat szakiknak" },
  description: "Bemondod a munkát, kész az árajánlat. A te áraiddal számol, az ügyfél linken kapja meg, és ott el is fogadja.",
};

const FAQ = [
  ["Kell telepíteni?", "Nem, böngészőben fut. A telefon kezdőképernyőjére is kiteheted."],
  ["Honnan tudja az áraimat?", "Az árlistádból. Egyszer beállítod, utána abból dolgozik."],
  ["Mi lesz a béta után?", "Írunk, mielőtt fizetős lesz. Ha nem kéred, nem kell tenned semmit."],
];

/** The public landing page, after FELULET-MINTA.html (styles in landing.css). */
export default function Home() {
  return (
    <div className="lnd flex-1">
      <div className="w">
        <header className="hd">
          <span className="lo">
            <LogoMark />
            SzakiAjánlat <BetaBadge />
          </span>
          <Link className="b o s" href="/belepes">
            Belépés
          </Link>
        </header>
        <div className="hr">
          <div>
            <h1>Bemondod a munkát, kész az árajánlat.</h1>
            <p className="ld">A te áraiddal számol. Az ügyfél linken kapja meg, és ott el is fogadja.</p>
            <div className="cta">
              <Link className="b p" href="/regisztracio">
                Kipróbálom ingyen
              </Link>
              <Link className="b o" href="/belepes?demo=1">
                Megnézem a demót
              </Link>
            </div>
          </div>
          <PhoneDemo />
        </div>
        <section className="sec">
          <h2>Mi a szakmád?</h2>
          <p className="m mt-2">Kész árlistával indulsz, csak át kell írnod.</p>
          <div className="trs">
            {Object.entries(TRADE_MARKS).map(([id, t]) => (
              <Link key={id} href={`/regisztracio?szakma=${id}`}>
                <Mark icon={t.icon} hue={t.hue} />
                {t.label}
              </Link>
            ))}
          </div>
        </section>
      </div>

      <section className="ca">
        <div className="w">
          <div>
            <h2>Kevesebb fölösleges felmérés</h2>
            <p className="m">Kapsz egy saját linket. Az ügyfél előre látja, kb. mennyibe kerül, és visszahívást kér.</p>
          </div>
          <CalcDemo />
        </div>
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
