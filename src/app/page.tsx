import type { Metadata } from "next";
import { LegalLinks } from "@/components/legal";
import Link from "next/link";
import { CheckIcon, MicIcon } from "@/components/icons";
import { MONTHLY_PRICE_HUF } from "@/lib/subscription";
import { BetaBadge } from "@/components/beta-badge";
import { formatHuf } from "@/lib/format";
import { TRADES } from "@/lib/trades";

export const metadata: Metadata = {
  title: "SzakiAjánlat: profi árajánlat, még mielőtt hazaérsz",
  description:
    "Burkolóknak, festőknek, villanyszerelőknek, autószerelőknek: bemondod a munkát a telefonnak, és kész a tételes árajánlat PDF-ben és linken. Amíg tart a béta, ingyenes.",
};

const FAQ = [
  {
    q: "Kell hozzá bármit telepíteni?",
    a: "Nem. Böngészőben fut, telefonon és számítógépen is. Ha szeretnéd, a kezdőképernyőre is kiteheted, és úgy működik, mint egy alkalmazás.",
  },
  {
    q: "Honnan tudja a program az áraimat?",
    a: "A szakmádhoz kapsz egy kész árlistát (például hidegburkolás négyzetméterre, konnektor darabra, olajcsere munkaórára). Ezeket egyszer átírod a saját áraidra, és onnantól minden ajánlat ezekből készül.",
  },
  {
    q: "Mi van, ha alanyi adómentes vagyok?",
    a: "A profilodban beállíthatod: 27% ÁFA, alanyi adómentes (AAM) vagy egyéb kulcs. Az ajánlat és a PDF ennek megfelelően számol.",
  },
  {
    q: "Hogyan kapja meg az ügyfél az ajánlatot?",
    a: "Küldesz neki egy linket SMS-ben, e-mailben vagy Viberen. Megnyitja, átnézi, és egy gombbal elfogadja vagy elutasítja. Te rögtön látod, mit döntött.",
  },
  {
    q: "Mennyibe kerül? Mi az a béta?",
    a: `A SzakiAjánlat most nyilvános bétában van, addig minden ingyenes, bankkártya sem kell. Közben még csiszolunk rajta, úgyhogy ha hibát találsz, szólj nyugodtan. A béta után várhatóan havi ${formatHuf(MONTHLY_PRICE_HUF)} + ÁFA lesz. Erről előre szólunk, és semmit nem vonunk le automatikusan.`,
  },
  {
    q: "Autószerelőként is használhatom?",
    a: "Igen. Az ajánlathoz felírhatod a rendszámot, a típust és a km-óra állást, és 30 nappal a műszaki vizsga lejárta előtt szólunk, hogy küldj emlékeztetőt az ügyfélnek.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-white">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-4">
        <span className="flex items-center gap-2 text-xl font-extrabold">
          <span>
            Szaki<span className="text-brand-600">Ajánlat</span>
          </span>
          <BetaBadge />
        </span>
        <nav className="flex items-center gap-2">
          <Link href="/belepes" className="btn-ghost px-4">
            Belépés
          </Link>
          <Link
            href="/regisztracio"
            className="btn-primary hidden px-4 sm:inline-flex"
          >
            Kipróbálom ingyen
          </Link>
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-5 pt-6 pb-16 md:grid-cols-2 md:pt-12">
          <div className="space-y-6">
            <p className="inline-block rounded-full bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-700">
              Szakiknak, akik a helyszínen dolgoznak
            </p>
            <h1 className="text-4xl leading-tight font-extrabold tracking-tight md:text-5xl">
              Profi árajánlat,{" "}
              <span className="text-brand-600">még mielőtt hazaérsz.</span>
            </h1>
            <p className="text-lg text-ink-700">
              Nincs több esti Excel-gyötrés. A SzakiAjánlat a saját áraidból
              tételes, profi árajánlatot készít PDF-ben és linken, az ügyfél
              pedig egy gombbal elfogadja.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href="/regisztracio"
                className="btn-primary min-h-14 px-8 text-lg"
              >
                Próbáld ki ingyen a béta alatt
              </Link>
              <Link
                href="/belepes?demo=1"
                className="btn-secondary min-h-14 px-8 text-lg"
              >
                Demó megnézése
              </Link>
            </div>
            <p className="text-sm text-ink-500">
              Amíg tart a béta, minden ingyenes. Bankkártya nem kell.
            </p>
          </div>

          <PhoneMockup />
        </section>

        {/* Problem */}
        <section className="bg-ink-900 py-16 text-white">
          <div className="mx-auto max-w-6xl px-5">
            <h2 className="max-w-2xl text-3xl font-bold">Ismerős?</h2>
            <ul className="mt-8 grid gap-4 md:grid-cols-3">
              {[
                [
                  "Este, fáradtan írod az ajánlatokat",
                  "Napközben dolgozol, az ajánlatírás marad estére vagy hétvégére.",
                ],
                [
                  "Az ügyfél nem vár",
                  "Aki előbb küld árat, általában azé a munka. Amíg te este írod, más már elküldte.",
                ],
                [
                  "Papíron, fejben, Excelben",
                  "Mennyit kértél a fugázásért legutóbb? Benne volt az anyag? Ki mondott rá igent? Ezt fejben tartani nem lehet.",
                ],
              ].map(([t, d]) => (
                <li
                  key={t}
                  className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10"
                >
                  <p className="text-lg font-semibold">{t}</p>
                  <p className="mt-2 text-white/70">{d}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Solution / 3 steps */}
        <section className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="text-3xl font-bold">Így megy, három lépésben</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              [
                "Bemondod",
                "Ott a helyszínen beszélsz a telefonba: „Tizenkét négyzetméter padlóburkolás, huszonöt négyzetméter csempézés, nyolc méter lábazat.”",
              ],
              [
                "Átnézed",
                "A tételek és az árak a saját árlistádból jönnek. Ha valami nem stimmel, egy koppintással javítod.",
              ],
              [
                "Elküldöd",
                "Mehet SMS-ben, e-mailben vagy Viberen, PDF-ben és linken. Amint az ügyfél elfogadja, értesítést kapsz.",
              ],
            ].map(([t, d], i) => (
              <li key={t} className="card relative p-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-600 text-lg font-bold text-white">
                  {i + 1}
                </span>
                <p className="mt-4 text-xl font-semibold">{t}</p>
                <p className="mt-2 text-ink-700">{d}</p>
              </li>
            ))}
          </ol>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              "Anyag és munkadíj külön soron",
              "27% ÁFA, alanyi adómentes vagy egyéb kulcs",
              "Kedvezmény, érvényességi idő, megjegyzés",
              "Rendes PDF a logóddal",
              "Értesítés, ha megnyitják vagy elfogadják",
              "Emlékeztető, ha 3 napja nincs válasz",
              "Autószerelőknek: rendszám, km-óra, műszaki vizsga figyelő",
              "Ügyféllista, ajánlatok másolása, számozás",
              "Kiteheted a telefon kezdőképernyőjére, mint egy appot",
            ].map((f) => (
              <p key={f} className="flex items-start gap-3 text-base">
                <CheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-green-700" />
                {f}
              </p>
            ))}
          </div>
        </section>

        {/* Trades */}
        <section className="bg-brand-50 py-12">
          <div className="mx-auto max-w-6xl px-5">
            <h2 className="text-2xl font-bold">Kész árlistával indulsz</h2>
            <ul className="mt-5 flex flex-wrap gap-2">
              {TRADES.map((t) => (
                <li
                  key={t.id}
                  className="rounded-full bg-white px-4 py-2 text-base font-medium ring-1 ring-brand-100"
                >
                  {t.label}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Pricing */}
        <section className="mx-auto max-w-6xl px-5 py-16" id="arak">
          <h2 className="text-3xl font-bold">Mennyibe kerül?</h2>
          <p className="mt-2 text-lg text-ink-700">
            Amíg tart a béta, semmibe.
          </p>
          <div className="mt-8 max-w-md rounded-3xl border-2 border-brand-600 bg-white p-8 shadow-lg">
            <p className="flex items-center gap-2 text-lg font-semibold text-brand-700">
              SzakiAjánlat <BetaBadge />
            </p>
            <p className="mt-2 flex items-baseline gap-2">
              <span className="text-5xl font-extrabold">0 Ft</span>
              <span className="text-ink-500">a béta alatt</span>
            </p>
            <p className="mt-2 text-ink-700">
              Korlátlan ajánlat, ügyfél és PDF. A béta után várhatóan{" "}
              {formatHuf(MONTHLY_PRICE_HUF)}/hó + ÁFA lesz, erről előre szólunk.
            </p>
            <ul className="mt-6 space-y-2">
              {[
                "Diktálás, a tételek maguktól összeállnak",
                "Ügyfél-link elfogadás gombbal",
                "PDF a logóddal",
                "Értesítések és emlékeztetők",
              ].map((f) => (
                <li key={f} className="flex gap-2">
                  <CheckIcon className="h-5 w-5 text-green-700" /> {f}
                </li>
              ))}
            </ul>
            <Link
              href="/regisztracio"
              className="btn-primary mt-8 w-full text-center text-base sm:text-lg"
            >
              Próbáld ki ingyen a béta alatt
            </Link>
            <p className="mt-3 text-center text-sm text-ink-500">
              Bankkártya nem kell, nincs automatikus terhelés.
            </p>
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto max-w-3xl px-5 pb-16">
          <h2 className="text-3xl font-bold">Gyakori kérdések</h2>
          <div className="mt-6 divide-y divide-slate-200 rounded-2xl border border-slate-200">
            {FAQ.map((f) => (
              <details key={f.q} className="group p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold">
                  {f.q}
                  <span
                    className="text-2xl text-brand-600 transition group-open:rotate-45"
                    aria-hidden
                  >
                    +
                  </span>
                </summary>
                <p className="mt-3 text-base text-ink-700">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Final CTA */}
        <section className="bg-brand-600 py-16 text-white">
          <div className="mx-auto max-w-3xl px-5 text-center">
            <h2 className="text-3xl font-bold">
              A következő ajánlatot már ne este írd.
            </h2>
            <p className="mt-3 text-lg text-white/90">
              Regisztrálsz, kiválasztod a szakmád, és már küldheted is az első
              ajánlatot.
            </p>
            <Link
              href="/regisztracio"
              className="btn mt-8 min-h-14 bg-white px-8 text-lg text-brand-700 hover:bg-brand-50"
            >
              Ingyenes regisztráció
            </Link>
          </div>
        </section>
      </main>

      <footer className="mx-auto w-full max-w-6xl px-5 py-8 text-sm text-ink-500">
        <p>
          © {new Date().getFullYear()} SzakiAjánlat · Árajánlat-készítő magyar
          szakembereknek
        </p>
        <LegalLinks className="mt-3" />
      </footer>
    </div>
  );
}

function PhoneMockup() {
  const rows = [
    ["Hidegburkolás (padló)", "12 m²", "114 000 Ft"],
    ["Falburkolás (csempézés)", "25 m²", "262 500 Ft"],
    ["Lábazat burkolása", "8 fm", "20 000 Ft"],
  ];
  return (
    <div className="mx-auto w-full max-w-xs" aria-hidden>
      <div className="rounded-[2.5rem] bg-ink-900 p-3 shadow-2xl">
        <div className="space-y-3 rounded-[2rem] bg-slate-50 p-4">
          <div className="flex items-center gap-2 rounded-xl bg-ink-900 px-3 py-3 text-sm text-white">
            <MicIcon className="h-5 w-5 text-brand-500" />
            „12 négyzetméter padló, 25 csempe…”
          </div>
          <div className="rounded-xl bg-white p-3 shadow-sm">
            <p className="text-xs font-semibold text-brand-700">
              ÁRAJÁNLAT · 2026/0042
            </p>
            <p className="font-bold">Fürdőszoba felújítás</p>
            <ul className="mt-2 divide-y divide-slate-100 text-xs">
              {rows.map(([n, q, p]) => (
                <li key={n} className="flex justify-between gap-2 py-1.5">
                  <span>
                    {n}
                    <span className="block text-ink-500">{q}</span>
                  </span>
                  <span className="font-semibold">{p}</span>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-sm font-bold">
              <span>Fizetendő</span>
              <span className="text-brand-700">503 555 Ft</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
            <span className="rounded-lg bg-green-700 py-2 text-center text-white">
              ✓ Elfogadom
            </span>
            <span className="rounded-lg border border-slate-300 bg-white py-2 text-center">
              Elutasítom
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
