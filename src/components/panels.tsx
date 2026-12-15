import Link from "next/link";
import type { ReactNode } from "react";

/*
 * The shared pieces of the app's look, taken from PANEL-MINTA-2.html: coloured panels with a
 * shape, the coloured sub-page header, the trade pattern, monograms and icons. Styles are in
 * globals.css under .app-shell.
 */

export type PanelColor = "or" | "nv" | "ye" | "bl" | "pi" | "gr" | "gy";

const PATHS = {
  ho: "M3 11l9-8 9 8M5 10v10h14V10",
  plus: "M12 5v14M5 12h14",
  doc: "M14 3H6a1 1 0 00-1 1v16a1 1 0 001 1h12a1 1 0 001-1V8zM14 3v5h5M9 13h6M9 17h6",
  bk: "M15 18l-6-6 6-6",
  mic: "M12 2a3 3 0 00-3 3v6a3 3 0 006 0V5a3 3 0 00-3-3zM5 11a7 7 0 0014 0M12 18v4",
} as const;

export function PIcon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg className="pic" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}

/* one shape per panel, in the other shade of the panel's colour */
const SHAPES: Record<Exclude<PanelColor, "or">, ReactNode> = {
  nv: <path d="M150 0v150A150 150 0 0 1 0 0h44a106 106 0 0 0 106 106V66A66 66 0 0 1 84 0z" />,
  ye: (
    <>
      <path d="M34 34a44 44 0 0 1 88 0v44H78a44 44 0 0 1-44-44z" />
      <path d="M78 88h36a36 36 0 1 1-36 36z" />
    </>
  ),
  bl: <path d="M6 150v-34a16 16 0 0 1 32 0v34zM44 150V84a16 16 0 0 1 32 0v66zM82 150V52a16 16 0 0 1 32 0v98zM120 150V20a16 16 0 0 1 32 0v130z" />,
  pi: <path d="M60 0h90v90A90 90 0 0 1 60 0z" />,
  gr: (
    <>
      <path d="M150 0v50h-50V0zM100 50v50H50z" />
      <path d="M150 50v50h-50z" />
    </>
  ),
  gy: (
    <>
      <circle cx="104" cy="46" r="34" />
      <path d="M36 90h70v60H36z" />
    </>
  ),
};

export function Shape({ color, size = 150 }: { color: Exclude<PanelColor, "or">; size?: number }) {
  return (
    <svg className="sh" viewBox="0 0 150 150" width={size} height={size} aria-hidden="true">
      {SHAPES[color]}
    </svg>
  );
}

/* trade patterns: one 56 grid, a different form per trade group. c = form colour, d = ground */
type Motif = "csempe" | "festek" | "cso" | "kerek" | "teto" | "level";
const MOTIF = (n: Motif, c: string, d: string, o: string) => {
  const ground = <rect x="1" y="1" width="54" height="54" fill={d} />;
  switch (n) {
    case "csempe":
      return (
        <>
          {ground}
          <path d="M1 1h54A54 54 0 0 1 1 55z" fill={c} />
          <path d="M1 1h26A26 26 0 0 1 1 27z" fill={o} />
        </>
      );
    case "festek":
      return (
        <>
          {ground}
          <path d="M1 1h54v22a27 27 0 0 1-54 0z" fill={c} />
        </>
      );
    case "cso":
      return (
        <>
          {ground}
          <path d="M38 1A37 37 0 0 1 1 38V18A17 17 0 0 0 18 1z" fill={c} />
        </>
      );
    case "kerek":
      return (
        <>
          {ground}
          <circle cx="28" cy="28" r="24" fill={c} />
          <circle cx="28" cy="28" r="9" fill={o} />
        </>
      );
    case "teto":
      return (
        <>
          {ground}
          <path d="M1 55V1l54 54z" fill={c} />
        </>
      );
    case "level":
      return (
        <>
          {ground}
          <path d="M1 1h27a27 27 0 0 1 27 27v27H28A27 27 0 0 1 1 28z" fill={c} />
        </>
      );
  }
};

const TRADE_MOTIF: Record<string, Motif> = {
  burkolo: "csempe",
  komuves: "csempe",
  gipszkartonos: "teto",
  festo: "festek",
  villanyszerelo: "cso",
  vizszerelo: "cso",
  klimaszerelo: "cso",
  autoszerelo: "kerek",
  tetofedo: "teto",
  acs: "teto",
  kertesz: "level",
};

/** The orange panels' pattern, chosen by the user's trade. `narrow` = the sub-page header crop. */
export function TradePattern({ trade, narrow = false }: { trade: string; narrow?: boolean }) {
  const n = TRADE_MOTIF[trade] ?? "csempe";
  const C = ["#161616", "#fff", "#d94f00"];
  const R = n === "festek" || n === "kerek" ? [0] : [0, 1, 3, 2, 2, 3, 1, 0, 1, 0, 2, 3];
  const cells: ReactNode[] = [];
  for (let i = 0; i < 12; i++) {
    if (i === 0 || i === 3 || i === 9) continue;
    const r = Math.floor(i / 3);
    const k = i * 2 + r;
    cells.push(
      <g key={i} transform={`translate(${(i % 3) * 56} ${r * 56}) rotate(${R[i % R.length] * 90} 28 28)`}>
        {MOTIF(n, C[k % 3], C[(k + 1) % 3], "#ff6a13")}
      </g>,
    );
  }
  return (
    <svg className="pt" viewBox={narrow ? "56 0 112 224" : "0 0 168 224"} aria-hidden="true">
      {cells}
    </svg>
  );
}

/** Coloured header of a sub-page: back link, big title, optional content under it. */
export function PageHeader({
  color,
  title,
  back = { href: "/app", label: "Kezdőlap" },
  backButton,
  trade = "",
  children,
}: {
  color: PanelColor;
  title: ReactNode;
  back?: { href: string; label: string };
  /** a button in place of the back link (the steps of the new quote) */
  backButton?: ReactNode;
  trade?: string;
  children?: ReactNode;
}) {
  return (
    <div className={`hd c-${color}`}>
      {color === "or" ? <TradePattern trade={trade} narrow /> : <Shape color={color} size={170} />}
      {backButton ?? (
        <Link href={back.href} className="bk">
          <PIcon name="bk" />
          {back.label}
        </Link>
      )}
      <div className="w-full">
        <h1 className="pbig">{title}</h1>
        {children}
      </div>
    </div>
  );
}

/** Small grey heading above a list. */
export function ListHeading({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <h2 id={id} className="lh">
      {children}
    </h2>
  );
}

export function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .map((x) => x[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "?"
  );
}

/** Monogram: four shapes in four colours, the same one for the same name every time. */
export function Monogram({ name, className = "" }: { name: string; className?: string }) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return (
    <span className={`av a${Math.abs(h) % 4} ${className}`} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
