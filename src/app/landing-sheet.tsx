"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { formatHuf, formatQty } from "@/lib/format";

type Row = [name: string, qty: number, unit: string, unitPrice: number];
type Demo = { label: string; said: [string, boolean][]; title: string; rows: Row[] };

const DEMOS: Demo[] = [
  {
    label: "Burkoló",
    said: [["Tizenkét", true], [" négyzetméter padló, ", false], ["huszonöt", true], [" négyzetméter csempe, ", false], ["nyolc", true], [" méter lábazat.", false]],
    title: "Fürdőszoba felújítás",
    rows: [
      ["Padlóburkolás", 12, "m²", 9500],
      ["Csempézés", 25, "m²", 10500],
      ["Lábazat", 8, "fm", 2500],
    ],
  },
  {
    label: "Festő",
    said: [["Hatvan", true], [" négyzetméter glettelés és festés, ", false], ["húsz", true], [" négyzetméter takarás, ", false], ["két", true], [" ajtó.", false]],
    title: "Nappali festése",
    rows: [
      ["Glettelés, festés", 60, "m²", 3000],
      ["Takarás", 20, "m²", 450],
      ["Ajtó mázolása", 2, "db", 15500],
    ],
  },
  {
    label: "Autószerelő",
    said: [["Első fékbetét csere, ", false], ["másfél", true], [" óra, plusz ", false], ["egy", true], [" garnitúra betét.", false]],
    title: "Fékbetét csere",
    rows: [
      ["Munkadíj", 1.5, "óra", 15000],
      ["Fékbetét garnitúra", 1, "db", 18000],
    ],
  },
];

type Token = { text: string; strong: boolean; row: number | null };

/** The sentence word by word; the n-th spoken quantity belongs to the n-th row of the quote. */
function tokenize(said: Demo["said"]): Token[] {
  let row = 0;
  const out: Token[] = [];
  for (const [text, strong] of said) {
    if (strong) out.push({ text, strong, row: row++ });
    else for (const w of text.match(/\s*\S+\s*/g) ?? []) out.push({ text: w, strong: false, row: null });
  }
  return out;
}

const reducedQuery = "(prefers-reduced-motion: reduce)";
function useReducedMotion() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(reducedQuery);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(reducedQuery).matches,
    () => false,
  );
}

const WORD_MS = 115;
const AFTER_QTY_MS = 260;
const COUNT_MS = 900;

/**
 * One run of the example: the words appear, each spoken quantity slides its row in, then the total
 * counts up. Runs once on load and again when the trade changes (the parent remounts it by key).
 * With reduced motion everything is shown at once (also in CSS, before hydration).
 */
function AnimatedSheet({ demo }: { demo: Demo }) {
  const reduced = useReducedMotion();
  const tokens = tokenize(demo.said);
  const [shown, setShown] = useState(0);
  const [done, setDone] = useState(false);
  const net = demo.rows.reduce((s, r) => s + r[1] * r[3], 0);
  const vat = Math.round(net * 0.27);
  const gross = net + vat;
  const [count, setCount] = useState(gross);

  useEffect(() => {
    if (reduced) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let raf = 0;
    let t = 350;
    tokens.forEach((tok, k) => {
      timers.push(setTimeout(() => setShown(k + 1), t));
      t += WORD_MS + (tok.strong ? AFTER_QTY_MS : 0);
    });
    timers.push(
      setTimeout(() => {
        setCount(0);
        setDone(true);
        const start = performance.now();
        const step = (now: number) => {
          const p = Math.min(1, (now - start) / COUNT_MS);
          setCount(Math.round(gross * (1 - Math.pow(2, -10 * p))));
          if (p < 1) raf = requestAnimationFrame(step);
          else setCount(gross);
        };
        raf = requestAnimationFrame(step);
      }, t + 150),
    );
    return () => {
      timers.forEach(clearTimeout);
      cancelAnimationFrame(raf);
    };
    // runs once per mount; a new trade remounts this component
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  const all = reduced;
  const rowShown = (r: number) => all || tokens.some((tok, k) => tok.row === r && k < shown);
  const hide = (visible: boolean) => (all || visible ? "lp-in" : "lp-out");

  return (
    <>
      <p className="mb-5 min-h-[4.3em] text-[21px] leading-snug font-semibold md:mb-7 md:text-[25px]">
        <span aria-hidden="true">„</span>
        {tokens.map((tok, k) =>
          tok.strong ? (
            <mark key={k} className={`${hide(k < shown)} border-b-[3px] border-ink-900 bg-transparent font-[800] text-inherit`}>
              {tok.text}
            </mark>
          ) : (
            <span key={k} className={hide(k < shown)}>
              {tok.text}
            </span>
          ),
        )}
        <span aria-hidden="true" className={hide(shown >= tokens.length)}>
          ”
        </span>
      </p>
      <div className="relative -mb-14 rounded-[18px] bg-white px-5 pt-5 pb-6 shadow-[0_28px_50px_-24px_rgb(70_25_0/0.55)] sm:px-7 md:-mr-10 md:-mb-20 md:pt-6 lg:-mr-14">
        <p className="flex justify-between gap-3 text-sm text-ink-500">
          <span>Árajánlat</span>
          <span>2026/0042</span>
        </p>
        <h2 className="mt-1 mb-4 text-2xl md:text-[28px]">{demo.title}</h2>
        {demo.rows.map((r, k) => (
          <p
            key={r[0]}
            className={`${hide(rowShown(k))} grid grid-cols-[minmax(0,1fr)_auto_auto] gap-x-3 border-t border-line py-3 sm:gap-x-4.5`}
          >
            <span>{r[0]}</span>
            <span className="whitespace-nowrap text-ink-500">
              {formatQty(r[1])} {r[2]}
            </span>
            <span className="min-w-[5.4em] text-right whitespace-nowrap sm:min-w-[6.2em]">{formatHuf(r[1] * r[3])}</span>
          </p>
        ))}
        <p className={`${hide(done)} flex justify-between border-t border-line py-3 text-ink-500`}>
          <span>Áfa 27%</span>
          <span>{formatHuf(vat)}</span>
        </p>
        <p className={`${hide(done)} total`}>
          <span className="text-lg">Fizetendő</span>
          <b className="display text-[30px] whitespace-nowrap sm:text-[36px]">{formatHuf(all ? gross : count)}</b>
        </p>
      </div>
    </>
  );
}

/** Landing page hero: an orange surface with the spoken sentence and the quote sheet it becomes. */
export function LandingSheet() {
  const [i, setI] = useState(0);
  return (
    <div className="rounded-[28px] bg-brand-600 px-5 pt-5 text-ink-900 sm:px-7 md:px-9 md:pt-8">
      <div className="mb-5 flex flex-wrap gap-1.5" role="group" aria-label="Szakma">
        {DEMOS.map((x, k) => (
          <button
            key={x.label}
            type="button"
            aria-pressed={k === i}
            onClick={() => setI(k)}
            className={`min-h-11 rounded-xl px-4 font-semibold transition-[background-color,color,transform] duration-150 ease-out active:scale-95 ${
              k === i ? "bg-ink-900 text-white" : "hover:bg-ink-900/10"
            }`}
          >
            {x.label}
          </button>
        ))}
      </div>
      <AnimatedSheet key={i} demo={DEMOS[i]} />
    </div>
  );
}
