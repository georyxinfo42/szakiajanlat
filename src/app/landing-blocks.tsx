"use client";

import { useState } from "react";
import { formatHuf } from "@/lib/format";

/** "What it does": four blocks of different size, each showing a real piece of the app. */

function Head({ title, text, dark = false }: { title: string; text: string; dark?: boolean }) {
  return (
    <div className="max-w-[34ch]">
      <h3 className="text-2xl md:text-[28px]">{title}</h3>
      <p className={`mt-2 text-[17px] leading-snug ${dark ? "text-white/75" : "text-ink-700"}`}>{text}</p>
    </div>
  );
}

function Accepted() {
  return (
    <section className="panel-dark flex flex-col justify-between gap-10 p-6 lg:col-span-7 md:p-9">
      <Head dark title="Látod, ha elfogadta" text="Az ügyfél linken nézi meg, ott fogadja el, és szólunk." />
      <div className="border-t border-white/25 pt-5">
        <p className="flex items-baseline justify-between gap-3 text-[15px]">
          <span className="font-semibold text-brand-600">Elfogadva</span>
          <span className="text-white/60">ma 9:41</span>
        </p>
        <p className="mt-2 text-lg leading-snug">Kovács Anna elfogadta a Fürdőszoba felújítás ajánlatot.</p>
        <p className="display mt-4 text-[40px] md:text-[52px]">{formatHuf(503555)}</p>
      </div>
    </section>
  );
}

const PRICES: [string, string, number][] = [
  ["Padlóburkolás", "m²", 9500],
  ["Csempézés", "m²", 10500],
  ["Fugázás", "m²", 1200],
];

function PriceList() {
  const [price, setPrice] = useState(String(PRICES[1][2]));
  return (
    <section className="panel flex flex-col justify-between gap-8 p-6 lg:col-span-5 md:p-8">
      <Head title="A te áraid" text="11 szakmához kész árlista. Átírod a sajátodra." />
      <div>
        {PRICES.map(([name, unit, p], k) => (
          <div key={name} className="flex min-h-14 items-center justify-between gap-3 border-t border-line-strong/60 py-2">
            <span>
              {name} <span className="text-ink-500">/ {unit}</span>
            </span>
            {k === 1 ? (
              <label className="flex items-center gap-2">
                <span className="sr-only">Csempézés ára</span>
                <input
                  value={price}
                  inputMode="numeric"
                  onChange={(e) => setPrice(e.target.value.replace(/\D/g, "").slice(0, 7))}
                  className="h-11 w-[6.5rem] rounded-xl bg-white px-3 text-right font-semibold tabular-nums transition-[outline-color] duration-150 focus:outline-2 focus:outline-ink-900"
                />
                <span>Ft</span>
              </label>
            ) : (
              <span className="font-semibold whitespace-nowrap">{formatHuf(p)}</span>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

const UNITS: [string, string][] = [
  ["1", "390 000 és 420 000 Ft között"],
  ["2", "760 000 és 820 000 Ft között"],
  ["3", "1 130 000 és 1 220 000 Ft között"],
];

function Calculator() {
  const [n, setN] = useState(0);
  return (
    <section className="panel flex flex-col justify-between gap-8 p-6 lg:col-span-5 md:p-8">
      <Head title="Árkalkulátor" text="Saját link, ahol az ügyfél ársávot kap, és visszahívást kér." />
      <div>
        <p className="mb-2 font-semibold">Hány beltéri egységről van szó?</p>
        <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Beltéri egységek">
          {UNITS.map(([label], k) => (
            <button
              key={label}
              type="button"
              aria-pressed={n === k}
              onClick={() => setN(k)}
              className={`min-h-12 rounded-xl font-semibold transition-[background-color,color,transform] duration-150 ease-out active:scale-95 ${
                n === k ? "bg-ink-900 text-white" : "bg-white hover:bg-white/60"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="mt-4 border-t-[3px] border-ink-900 pt-3 text-sm text-ink-500">Anyaggal és munkadíjjal, bruttó</p>
        <p className="display mt-1 text-[24px] md:text-[28px]" aria-live="polite">
          {UNITS[n][1]}
        </p>
      </div>
    </section>
  );
}

function Inspection() {
  return (
    <section className="panel-dark flex flex-col justify-between gap-10 p-6 lg:col-span-7 md:p-9">
      <Head dark title="Autószerelőknek" text="Rendszám, kilométer, és jelzés a műszaki lejárta előtt 30 nappal." />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <span className="rounded-lg border-[3px] border-ink-900 bg-white px-4 py-1.5 text-[34px] leading-none font-[800] tracking-[0.04em] text-ink-900 [font-stretch:100%]">
          ABC-123
        </span>
        <div>
          <p className="text-white/75">Opel Astra, 2015, 184 000 km</p>
          <p className="text-lg font-semibold">
            Műszaki: 2027. 01. 10. <span className="text-brand-600">26 nap múlva lejár</span>
          </p>
        </div>
      </div>
    </section>
  );
}

export function LandingBlocks() {
  return (
    <div className="grid gap-3 md:gap-4 lg:grid-cols-12">
      <Accepted />
      <PriceList />
      <Calculator />
      <Inspection />
    </div>
  );
}
