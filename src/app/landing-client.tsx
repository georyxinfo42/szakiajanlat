"use client";

import { useState } from "react";

/* The calculator example of the landing page. */

const RANGES = ["390 000 és 420 000 Ft között", "760 000 és 820 000 Ft között", "1 130 000 és 1 220 000 Ft között"];

/** "Hány beltéri klíma kell?": the price range the customer sees on the trade's own link. */
export function CalcDemo() {
  const [n, setN] = useState(1);
  return (
    <div className="cb">
      <b>Hány beltéri klíma kell?</b>
      <div className="g" role="group" aria-label="Beltéri egységek">
        {[1, 2, 3].map((x) => (
          <button key={x} type="button" aria-pressed={x === n} onClick={() => setN(x)}>
            {x}
          </button>
        ))}
      </div>
      <span className="m">Anyaggal és munkadíjjal, bruttó</span>
      <p className="num" aria-live="polite">
        {RANGES[n - 1].replace(/(\d) (?=\d)/g, "$1 ").replace(" Ft", " Ft")}
      </p>
    </div>
  );
}
