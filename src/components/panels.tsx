import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { categoryMark } from "@/lib/marks";
import { LogoMark } from "./logo";

/*
 * The shared pieces of the app's look, taken from FELULET-MINTA.html: page titles, group headings,
 * rows, marks, monograms and icons. Styles are in globals.css under .app-shell.
 */

/* the icons of FELULET-MINTA.html */
export const ICON_PATHS = {
  plus: "M12 5v14M5 12h14",
  x: "M6 6l12 12M18 6L6 18",
  ch: "M9 6l6 6-6 6",
  bk: "M15 6l-6 6 6 6",
  ok: "M5 12.5l4.5 4.5L19 7.5",
  se: "M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z",
  ml: "M4 6h16v12H4zM4 7l8 6 8-6",
  lk: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3",
  ps: "M8 5v14M16 5v14",
  pl: "M8 5l11 7-11 7z",
  mic: "M12 3a3 3 0 00-3 3v5a3 3 0 006 0V6a3 3 0 00-3-3zM5.5 11a6.5 6.5 0 0013 0M12 17.5V21",
  doc: "M14 3H7a1 1 0 00-1 1v16a1 1 0 001 1h11a1 1 0 001-1V8zM14 3v5h5M9.5 13h6M9.5 17h6",
  us: "M9 12a4 4 0 100-8 4 4 0 000 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 4.5a4 4 0 010 7M22 21c0-3-1.5-5-4-5.5",
  tag: "M4 12V5a1 1 0 011-1h7l8 8-8 8zM8.5 8.5h.01",
  mo: "M4 7h16M4 12h16M4 17h16",
  clock: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3.5 2",
  pen: "M4 20l1-4L16 5l3 3L8 19zM14 7l3 3",
  send: "M21 3L10 14M21 3l-7 18-4-7-7-4z",
  up: "M9 12a4 4 0 100-8 4 4 0 000 8zM2 21c0-4 3-6 7-6 2 0 4 .5 5 1.5M18 14v6M15 17h6",
  ham: "M14 6l4 4M12.5 4.5L17 3l4 4-1.5 4.5-3-3L6 19a1.7 1.7 0 01-2.5-2.5L14 6z",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  rol: "M4 4h13v5H4zM17 6.5h3V12h-8v3M10.5 15h3v6h-3z",
  spk: "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 16v4M17 18h4",
  wr: "M15 4a5 5 0 00-5 6.5L4 16.5 7.5 20l6-6A5 5 0 0020 9l-3 2.5-3-.5-.5-3z",
  tr: "M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z",
  box: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9",
  disc: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 15a3 3 0 100-6 3 3 0 000 6zM12 3v3M12 18v3M3 12h3M18 12h3",
  car: "M4 16v-4l2-5h12l2 5v4zM4 12h16M6 16v2.5M18 16v2.5M7.5 14h.01M16.5 14h.01",
  eng: "M7 9h3V6h5v3h2l2 2h2v6h-2l-2 2H9l-2-2H4v-6h3z",
  bolt: "M13 3L5 14h6l-1 7 8-11h-6z",
  sno: "M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5",
  shi: "M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6zM9 12l2 2 4-4",
  leaf: "M5 19C4 10 10 5 20 4c0 10-5 16-14 14M5 19c2-5 5-8 9-10",
  drop: "M12 3c4 5 6 8 6 11a6 6 0 01-12 0c0-3 2-6 6-11z",
  fla: "M12 3c1 4 5 6 5 11a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-6 1-10z",
  roof: "M3 12l9-8 9 8M6 10v10h12V10M10 20v-5h4v5",
  fen: "M5 8l2-3 2 3v12H5zM15 8l2-3 2 3v12h-4zM9 11h6M9 16h6",
  calc: "M6 3h12v18H6zM9 7h6M9.5 12h.01M14.5 12h.01M9.5 16h.01M14.5 16h.01",
  bell: "M6 17V11a6 6 0 0112 0v6l1.5 1.5h-15zM10 21h4",
} as const;

export type IconName = keyof typeof ICON_PATHS;

export function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  return (
    <svg className={`i ${className}`} viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

/** A mark: the icon on its pale colour. hue null = the neutral grey mark. */
export function Mark({ icon, hue = null, className = "" }: { icon: IconName; hue?: number | null; className?: string }) {
  return (
    <span className={`k${hue == null ? " n" : ""} ${className}`} style={{ "--h": hue ?? 0 } as CSSProperties} aria-hidden="true">
      <Icon name={icon} />
    </span>
  );
}

/** The mark of a price-list group (same everywhere). */
export function GroupMark({ group, className }: { group: string; className?: string }) {
  const m = categoryMark(group);
  return <Mark icon={m.icon} hue={m.hue} className={className} />;
}

/** The logo with the name, as at the top of the sample; `badge` = the small "béta". */
export function AppLogo({ badge }: { badge?: ReactNode }) {
  return (
    <>
      <LogoMark className="lg" />
      SzakiAjánlat
      {badge}
    </>
  );
}

/** The top of a page: a back link on deeper pages, the title, and what belongs right under it. */
export function PageHeader({
  title,
  back,
  children,
}: {
  title: ReactNode;
  back?: { href: string; label: string };
  children?: ReactNode;
}) {
  return (
    <div className="pgh">
      {back && (
        <Link href={back.href} className="bk">
          <Icon name="bk" />
          {back.label}
        </Link>
      )}
      <h1>{title}</h1>
      {children}
    </div>
  );
}

/** Heading above a card: the title and an optional count. */
export function GroupHeading({ children, count, id }: { children: ReactNode; count?: number; id?: string }) {
  return (
    <h2 id={id} className="gh">
      {children}
      {count != null && <span>{count}</span>}
    </h2>
  );
}

/** A ruled row that leads somewhere: text left, optional value right, chevron. */
export function LinkRow({
  href,
  label,
  sub,
  value,
  lead,
  plain = false,
}: {
  href: string;
  label: ReactNode;
  sub?: ReactNode;
  value?: ReactNode;
  lead?: ReactNode;
  /** a plain <a> (route handlers that redirect) */
  plain?: boolean;
}) {
  const inner = (
    <>
      {lead}
      <span className="g">
        <b>{label}</b>
        {sub != null && <small>{sub}</small>}
      </span>
      {value != null && <small className="max-w-[50%] text-right">{value}</small>}
      <Icon name="ch" className="ch" />
    </>
  );
  return plain ? (
    <a href={href} className="ln">
      {inner}
    </a>
  ) : (
    <Link href={href} className="ln">
      {inner}
    </Link>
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

/** Monogram: the initials in a round mark. */
export function Monogram({ name }: { name: string }) {
  return (
    <span className="k av" aria-hidden="true">
      {initials(name)}
    </span>
  );
}
