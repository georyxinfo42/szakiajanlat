"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { ICON_PATHS, type IconName } from "./panels";
import { categoryMark } from "@/lib/marks";
import "./phone-demo.css";

/*
 * The phone that plays by itself (landing page, login): you say the job, the customer accepts it on
 * their phone, you get told. Copied from FELULET-MINTA.html. With reduced motion it is a still
 * picture; the step buttons still switch scenes.
 */

const T = [5200, 5400, 5400];
const SN = ["Bemondod", "Ő elfogadja", "Szólunk neked"];
const ft = (n: number) => Math.round(n).toLocaleString("hu-HU").replace(/\s/g, " ") + " Ft";
const ic = (n: IconName) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON_PATHS[n]}"/></svg>`;
const kk = (n: IconName, h: number | null) => `<span class="k${h == null ? " g" : ""}" style="--h:${h ?? 0}">${ic(n)}</span>`;
const ck = (group: string) => {
  const m = categoryMark(group);
  return kk(m.icon, m.hue);
};
const LG =
  '<svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#0b6b4b"/><path fill="#fff" d="M11 6h10a6 6 0 0 1 6 6v5a6 6 0 0 1-6 6h-6l-5.2 4.3A.5.5 0 0 1 9 27v-4.4A6 6 0 0 1 5 17v-5a6 6 0 0 1 6-6z"/><path d="M11 14.6l3.6 3.6 6.6-7" fill="none" stroke="#0b6b4b" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function screens() {
  const n = 399700;
  const st =
    '<svg viewBox="0 0 50 14" fill="currentColor"><rect x="0" y="8" width="3" height="5" rx="1"/><rect x="5" y="5" width="3" height="8" rx="1"/><rect x="10" y="2" width="3" height="11" rx="1"/><rect x="24" y="2" width="21" height="11" rx="3.5" fill="none" stroke="currentColor" stroke-width="1.3"/><rect x="26" y="4" width="15" height="7" rx="2"/></svg>';
  const wd = "Tizenkét méter padló, huszonöt méter csempe, nyolc méter lábazat."
    .split(" ")
    .map((w, i) => `<span class="wd" style="--d:${0.4 + i * 0.17}">${w} </span>`)
    .join("");
  const items: [string, string, number][] = [
    ["Padlóburkolás", "Burkolás", 114000],
    ["Csempézés", "Burkolás", 262500],
    ["Lábazat", "Befejezés", 23200],
  ];
  return `<div class="sb"><span>9:41</span><i></i>${st}</div>
<div class="sn"><p class="ti">Új ajánlat</p><div class="cd vo"><span class="wv">${[0, 1, 2, 3, 4].map((i) => `<i style="--n:${i}"></i>`).join("")}</span><p>${wd}</p></div>${items.map((a, i) => `<div class="cd it up" style="--d:${2.1 + i * 0.28}">${ck(a[1])}<span>${a[0]}</span><b>${ft(a[2])}</b></div>`).join("")}<div class="ft up" style="--d:3.1"><b>${ft(n)}</b><span class="bt pr" style="--d:4">Küldés</span></div></div>
<div class="sn"><p class="ti"><small>Az ügyfél telefonja</small>Kovács Burkolás</p><p class="cd ms up" style="--d:.4">Jó napot! Itt az árajánlat a fürdőszobára.</p><p class="cd ms up" style="--d:.9;color:var(--a);font-weight:750"><span class="pr" style="--d:1.6;display:block">Ajánlat megnyitása</span></p><div class="sh" style="--d:2"><span class="m">Árajánlat</span><b style="font-size:1.2em">Fürdőszoba felújítás</b><span class="bg">${ft(n)}</span><span class="m">Padló, csempe, lábazat</span><span class="bt pr" style="--d:3.3">Elfogadom</span><div class="dn" style="--d:3.8">${ic("ok")}Elfogadva</div></div></div>
<div class="sn"><p class="ti">Ajánlatok</p><div class="cd nt" style="--d:.4">${LG}<span><b>Kovács Anna elfogadta</b><br>Fürdőszoba, ${ft(n)}</span></div><div class="tot"><span>Elfogadott munkák</span><b><i class="of" style="--d:2.9">${ft(584800)}</i><i class="wd" style="--d:3.1">${ft(584800 + n)}</i></b></div><div class="cd rw up" style="--d:3.3">${kk("ok", 155)}<span><b>Kovács Anna</b><small>Elfogadva, most</small></span></div><div class="cd rw">${kk("send", 250)}<span><b>Nagy Éva</b><small>Elküldve, tegnap</small></span></div><div class="cd rw">${kk("pen", null)}<span><b>Tóth Anna</b><small>Piszkozat</small></span></div></div>
<div class="hm"></div>`;
}

const SCREENS = screens();

export function PhoneDemo() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const s = ref.current!;
    const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
    const sn = [...s.querySelectorAll<HTMLElement>(".sn")];
    const steps = [...s.querySelectorAll<HTMLElement>(".st")];
    const pa = s.querySelector<HTMLButtonElement>(".pa")!;
    let cur = 0,
      tm = 0,
      left = 0,
      t0 = 0,
      user = false,
      vis = true;
    const paint = () => {
      sn.forEach((e, i) => e.classList.toggle("c", i == cur));
      steps.forEach((e, i) => {
        e.setAttribute("aria-pressed", String(i == cur));
        e.classList.remove("run");
        e.classList.toggle("full", i < cur || (still && i == cur));
        if (i == cur && !still) {
          void e.offsetWidth;
          e.classList.add("run");
        }
      });
    };
    const go = () => {
      clearTimeout(tm);
      if (still) return;
      const on = !user && vis && !document.hidden;
      s.classList.toggle("pz", !on);
      if (on) {
        t0 = performance.now();
        tm = window.setTimeout(() => play((cur + 1) % 3), left);
      }
    };
    const play = (i: number) => {
      clearTimeout(tm);
      cur = i;
      left = T[i];
      paint();
      go();
    };
    const hold = () => {
      if (tm && t0) {
        left = Math.max(60, left - (performance.now() - t0));
        t0 = 0;
      }
      go();
    };
    const click = (e: MouseEvent) => {
      const b = (e.target as HTMLElement).closest("button");
      if (!b) return;
      if (b.dataset.sn) play(+b.dataset.sn);
      else if (b === pa) {
        user = !user;
        pa.innerHTML = ic(user ? "pl" : "ps");
        pa.setAttribute("aria-label", user ? "Bemutató indítása" : "Bemutató megállítása");
        hold();
      }
    };
    if (still) pa.hidden = true;
    s.addEventListener("click", click);
    document.addEventListener("visibilitychange", hold);
    const io = new IntersectionObserver(
      (e) => {
        const v = e[0].isIntersecting;
        if (v != vis) {
          vis = v;
          hold();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(s);
    play(0);
    return () => {
      clearTimeout(tm);
      io.disconnect();
      s.removeEventListener("click", click);
      document.removeEventListener("visibilitychange", hold);
    };
  }, []);

  return (
    <div className="show" ref={ref}>
      <div
        className="ph"
        role="img"
        aria-label="Bemutató: bemondod a munkát, elkészül az ajánlat, az ügyfél a telefonján elfogadja, te értesítést kapsz."
      >
        <div className="bz">
          <div className="sc" aria-hidden="true" dangerouslySetInnerHTML={{ __html: SCREENS }} />
        </div>
      </div>
      <div className="steps">
        {SN.map((x, i) => (
          <button key={x} type="button" className="st" data-sn={i} style={{ "--t": `${T[i]}ms` } as CSSProperties}>
            {x}
          </button>
        ))}
        <button type="button" className="pa" aria-label="Bemutató megállítása">
          <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
            <path d={ICON_PATHS.ps} />
          </svg>
        </button>
      </div>
    </div>
  );
}
