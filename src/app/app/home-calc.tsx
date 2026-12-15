"use client";

import { useState } from "react";

/** The calculator panel's slider: the bands were worked out on the server from the user's own prices. */
export function HomeCalc({ values, texts, unit, start }: { values: number[]; texts: string[]; unit: string; start: number }) {
  const [i, setI] = useState(start);
  const pct = values.length > 1 ? (i / (values.length - 1)) * 100 : 0;
  return (
    <>
      <output className="calc pbig" aria-live="polite">
        {texts[i]}
      </output>
      <p className="pm">
        Ezt látja az ügyfél {String(values[i]).replace(".", ",")} {unit} esetén
      </p>
      <input
        type="range"
        className="rg"
        min={0}
        max={values.length - 1}
        value={i}
        onChange={(e) => setI(Number(e.target.value))}
        aria-label={`Mennyiség (${unit})`}
        aria-valuetext={`${values[i]} ${unit}`}
        style={{ ["--f" as string]: `${pct}%` }}
      />
    </>
  );
}
