"use client";

import { useEffect, useRef, useState } from "react";

/* The interactive parts of the landing page, copied from FOOLDAL-MINTA-3.html. */

const ft = (n: number) => n.toLocaleString("hu-HU").replace(/\s/g, " ") + " Ft";

function MicIcon() {
  return (
    <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2a3 3 0 00-3 3v6a3 3 0 006 0V5a3 3 0 00-3-3zM5 11a7 7 0 0014 0M12 18v4" />
    </svg>
  );
}

type Line = [string, number, string, number];
const DEMO: Record<string, [string, Line[]]> = {
  Burkoló: [
    "Tizenkét négyzetméter padló, huszonöt négyzetméter csempe, nyolc méter lábazat.",
    [["Padlóburkolás", 12, "m²", 9500], ["Csempézés", 25, "m²", 10500], ["Lábazat", 8, "fm", 2900]],
  ],
  Festő: [
    "Hatvan négyzetméter glettelés és festés, tizenöt méter élvédő.",
    [["Glettelés", 60, "m²", 2200], ["Falfestés", 60, "m²", 1800], ["Élvédő", 15, "fm", 900]],
  ],
  Autószerelő: [
    "Olajcsere, két fékbetét, három óra munka.",
    [["Olajcsere", 1, "db", 15000], ["Fékbetét", 2, "db", 18000], ["Munkadíj", 3, "óra", 12000]],
  ],
};

/** The opening example: a trade switcher and the quote the sentence becomes. "Küldés" is decoration. */
export function HeroDemo() {
  const [k, setK] = useState("Burkoló");
  const [say, lines] = DEMO[k];
  return (
    <div className="ph">
      <div className="tabs" role="group" aria-label="Szakma">
        {Object.keys(DEMO).map((x) => (
          <button key={x} type="button" aria-pressed={x === k} onClick={() => setK(x)}>
            {x}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <p className="say">
          <MicIcon />
          <span>{say}</span>
        </p>
        {lines.map((a) => (
          <div className="ln" key={a[0]}>
            <span>
              {a[0]}
              <small>
                {a[1]} {a[2]} × {ft(a[3])}
              </small>
            </span>
            <b>{ft(a[1] * a[3])}</b>
          </div>
        ))}
        <div className="tt">
          <span>
            <small>Fizetendő</small>
            <span className="num">{ft(lines.reduce((s, a) => s + a[1] * a[3], 0))}</span>
          </span>
          <span className="ex">
            <i aria-hidden="true">Küldés</i>
            <small>Példa</small>
          </span>
        </div>
      </div>
    </div>
  );
}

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

const MIC_HTML =
  '<div class="mic"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a3 3 0 00-3 3v6a3 3 0 006 0V5a3 3 0 00-3-3zM5 11a7 7 0 0014 0M12 18v4"/></svg></div>';
const LOGO_HTML =
  '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#0b6b4b"/><path fill="#fff" d="M11 6h10a6 6 0 0 1 6 6v5a6 6 0 0 1-6 6h-6l-5.2 4.3A.5.5 0 0 1 9 27v-4.4A6 6 0 0 1 5 17v-5a6 6 0 0 1 6-6z"/><path d="M11 14.6l3.6 3.6 6.6-7" fill="none" stroke="#0b6b4b" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const OK_HTML = '<svg class="i" viewBox="0 0 24 24"><path d="M5 12l5 5L20 7"/></svg>';

/** The three scenes played on the turning phone. --d = when a piece starts (seconds). */
function phoneScenes() {
  const n = 399700;
  const F = ft;
  const words = "Tizenkét négyzetméter padló, huszonöt négyzetméter csempe, nyolc méter lábazat."
    .split(" ")
    .map((w, i) => `<span class="wd" style="--d:${0.4 + i * 0.16}">${w} </span>`)
    .join("");
  const items: [string, number][] = [["Padlóburkolás", 114000], ["Csempézés", 262500], ["Lábazat", 23200]];
  return [
    /* 1. te: bemondod, és összeáll az ajánlat */
    `<p class="hh">Új ajánlat</p>${MIC_HTML}<p class="cd tx">${words}</p>${items.map((a, i) => `<p class="cd it up" style="--d:${2.1 + i * 0.25}"><span>${a[0]}</span><b>${F(a[1])}</b></p>`).join("")}<div class="ft up" style="--d:2.9"><b>${F(n)}</b><span class="bt pr" style="--d:3.6">Küldés</span></div>`,
    /* 2. az ügyfél: megkapja, megnyitja, elfogadja */
    `<p class="hh"><small>Az ügyfél telefonja</small>Kovács Burkolás</p><p class="ms up" style="--d:.5">Jó napot! Itt az árajánlat a fürdőszobára:</p><p class="ms up" style="--d:1"><span class="pr" style="--d:1.7;display:block;color:var(--a);font-weight:750">Ajánlat megnyitása</span></p><div class="sh" style="--d:2.1"><span style="color:var(--mut)">Árajánlat</span><b style="font-size:1.2em">Fürdőszoba felújítás</b><span class="bg">${F(n)}</span><span style="color:var(--mut)">Padló, csempe, lábazat</span><span class="bt pr" style="--d:3.3">Elfogadom</span><div class="dn" style="--d:3.8">${OK_HTML}Elfogadva</div></div>`,
    /* 3. te: értesítés jön, nő az összeg */
    `<p class="hh gz"><small>Elfogadott munkák</small><span class="sm"><span class="of" style="--d:3">${F(584800)}</span><span class="wd" style="--d:3.2">${F(584800 + n)}</span></span></p><div class="nt" style="--d:.5">${LOGO_HTML}<span><b>Kovács Anna elfogadta</b><br>Fürdőszoba, ${F(n)}</span></div><div class="cd rw up" style="--d:1.7"><span><b>Kovács Anna</b><small>Fürdőszoba felújítás</small></span><span class="ok">Elfogadva</span></div><div class="cd rw"><span><b>Nagy Éva</b><small>Nappali burkolás</small></span><small>Tegnap</small></div><div class="cd rw"><span><b>Tóth Anna</b><small>Terasz burkolás</small></span><small>Piszkozat</small></div>`,
  ]
    .map((x) => `<div class="sc">${x}</div>`)
    .join("");
}

/**
 * "Három lépés": three plain cards. With scripts and motion allowed, the section becomes a tall
 * scroll run with a 3D phone that turns between the three scenes (as in the mockup).
 */
export function Steps() {
  const sec = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    const S = sec.current!;
    const B = box.current!;
    const li = [...S.querySelectorAll("li")];
    const dt = [...S.querySelectorAll(".dt i")];
    B.innerHTML =
      [...Array(9)].map((_, i) => `<div class="e" style="transform:translateZ(${i * 2 - 9}px)"></div>`).join("") +
      `<div class="fc" style="transform:translateZ(9px)">${phoneScenes()}</div>`;
    S.classList.add("on");
    const sc = [...B.querySelectorAll(".sc")];
    let t = 0;
    let last = "";
    const ease = (x: number) => x * x * (3 - 2 * x);
    const clamp = (x: number) => Math.max(0, Math.min(1, x));
    const f = () => {
      t = 0;
      const r = S.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - innerHeight));
      /* két fordulat: 24-44% és 60-80%; a képernyő élénél vált */
      const u = ease(clamp((p - 0.24) / 0.2));
      const v = ease(clamp((p - 0.6) / 0.2));
      const n = Number(u >= 0.5) + Number(v >= 0.5);
      const turn = u < 1 ? u : v;
      const ang = turn * 180 - (turn >= 0.5 ? 180 : 0);
      const rest = -16 + 32 * p;
      const ent = ease(clamp(1 - r.top / innerHeight));
      B.style.transform = `translateY(${(1 - ent) * 60}px) rotateX(${(1 - ent) * 28 + 5 - 5 * p}deg) rotateY(${ang + rest * (1 - Math.sin(turn * Math.PI))}deg)`;
      const near = r.top < innerHeight * 0.35;
      const key = n + (near ? "" : "x");
      if (key !== last) {
        last = key;
        [li, dt, sc].forEach((a) => a.forEach((e, i) => e.classList.toggle("c", i === n && (a !== sc || near))));
      }
    };
    const q = () => {
      if (!t) t = requestAnimationFrame(f);
    };
    addEventListener("scroll", q, { passive: true });
    addEventListener("resize", q);
    f();
    return () => {
      removeEventListener("scroll", q);
      removeEventListener("resize", q);
      cancelAnimationFrame(t);
      S.classList.remove("on");
      B.innerHTML = "";
      B.style.transform = "";
      li.forEach((e) => e.classList.remove("c"));
    };
  }, []);

  return (
    <section className="st w" id="lepes" ref={sec}>
      <div className="stk">
        <h2>Három lépés, még a helyszínen</h2>
        <ol>
          <li>
            <div className="sc">
              <div className="mic">
                <MicIcon />
              </div>
            </div>
            <h3>Bemondod</h3>
            <p className="m">Vagy kiválasztod az árlistádból.</p>
          </li>
          <li>
            <div className="sc">
              <p className="sms">
                Jó napot! Itt az árajánlat a fürdőszobára: <u>Ajánlat megnyitása</u>
              </p>
            </div>
            <h3>Megkapja, és elfogadja</h3>
            <p className="m">A telefonján nyílik meg, alkalmazás nélkül.</p>
          </li>
          <li>
            <div className="sc">
              <div className="no">
                <p>
                  <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5 12l5 5L20 7" />
                  </svg>
                  Elfogadva
                </p>
                <p>Kovács Anna, Fürdőszoba</p>
                <p className="num">399 700 Ft</p>
              </div>
            </div>
            <h3>Rögtön szólunk</h3>
            <p className="m">Látod, melyik munka a tiéd.</p>
          </li>
        </ol>
        <div className="vw" aria-hidden="true">
          <div className="bx" ref={box} />
        </div>
        <div className="dt" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
      </div>
    </section>
  );
}
