"use client";

import { useState } from "react";

/** What the customer sees at each quantity: the bands were worked out on the server from your own prices. */
export function PreviewSlider({ values, texts, unit, start }: { values: number[]; texts: string[]; unit: string; start: number }) {
  const [i, setI] = useState(start);
  return (
    <div>
      <output className="block text-[25px] font-[750] tracking-[-0.02em] [overflow-wrap:anywhere]" aria-live="polite">
        {texts[i]}
      </output>
      <p className="text-[#62666d]">
        Ezt látja az ügyfél {String(values[i]).replace(".", ",")} {unit} esetén
      </p>
      {values.length > 1 && (
        <input
          type="range"
          className="mt-2 h-11 w-full accent-[#0b6b4b]"
          min={0}
          max={values.length - 1}
          value={i}
          onChange={(e) => setI(Number(e.target.value))}
          aria-label={`Mennyiség (${unit})`}
          aria-valuetext={`${values[i]} ${unit}`}
        />
      )}
    </div>
  );
}
