"use client";

import { useState } from "react";
import { formatHuf, formatQty } from "@/lib/format";

type Row = [name: string, qty: number, unit: string, unitPrice: number];

const DEMOS: { label: string; said: [string, boolean][]; title: string; rows: Row[] }[] = [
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

/** Landing page: what you say, and the quote sheet it becomes. The trade tabs switch the example. */
export function LandingSheet() {
  const [i, setI] = useState(0);
  const d = DEMOS[i];
  const net = d.rows.reduce((s, r) => s + r[1] * r[3], 0);
  const vat = Math.round(net * 0.27);
  return (
    <div className="-mb-[90px]">
      <div className="mb-2.5 flex gap-4.5" role="group" aria-label="Szakma">
        {DEMOS.map((x, k) => (
          <button
            key={x.label}
            type="button"
            aria-pressed={k === i}
            onClick={() => setI(k)}
            className={`min-h-11 border-b-2 font-semibold ${k === i ? "border-ink-900" : "border-transparent"}`}
          >
            {x.label}
          </button>
        ))}
      </div>
      <p className="mb-4 min-h-[3.9em] text-xl leading-snug font-medium">
        „
        {d.said.map(([t, strong], k) =>
          strong ? (
            <mark key={k} className="border-b-[3px] border-ink-900 bg-transparent font-[750] text-inherit">
              {t}
            </mark>
          ) : (
            <span key={k}>{t}</span>
          ),
        )}
        ”
      </p>
      <div className="sheet sm:px-6.5">
        <p className="flex justify-between gap-3 text-sm text-ink-500">
          <span>Árajánlat</span>
          <span>2026/0042</span>
        </p>
        <h2 className="mt-1 mb-3.5 text-2xl">{d.title}</h2>
        {d.rows.map((r) => (
          <p key={r[0]} className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-x-3 border-t border-line py-2.75 sm:gap-x-4.5">
            <span>{r[0]}</span>
            <span className="whitespace-nowrap text-ink-500">
              {formatQty(r[1])} {r[2]}
            </span>
            <span className="min-w-[5.4em] text-right whitespace-nowrap sm:min-w-[6.2em]">{formatHuf(r[1] * r[3])}</span>
          </p>
        ))}
        <p className="flex justify-between border-t border-line py-2.75 text-ink-500">
          <span>Áfa 27%</span>
          <span>{formatHuf(vat)}</span>
        </p>
        <p className="total text-lg">
          <span>Fizetendő</span>
          <b className="text-2xl tracking-tight whitespace-nowrap sm:text-[28px]">{formatHuf(net + vat)}</b>
        </p>
      </div>
    </div>
  );
}
