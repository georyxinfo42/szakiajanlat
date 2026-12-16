import Link from "next/link";
import type { ReactNode } from "react";
import { LogoMark } from "./logo";
import { BetaBadge } from "./beta-badge";

/*
 * The shared pieces of the app's look, taken from PANEL-MINTA-3.html: the green header band, group
 * headings, ruled rows, monograms and icons. Styles are in globals.css under .app-shell.
 */

const PATHS = {
  doc: "M14 3H6a1 1 0 00-1 1v16a1 1 0 001 1h12a1 1 0 001-1V8zM14 3v5h5M9 13h6M9 17h6",
  us: "M9 12a4 4 0 100-8 4 4 0 000 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 4a4 4 0 010 8M22 21c0-3-2-5-4-5.5",
  tag: "M3 12V4a1 1 0 011-1h8l9 9-9 9zM7.5 7.5h.01",
  mo: "M4 7h16M4 12h16M4 17h16",
  plus: "M12 5v14M5 12h14",
  x: "M6 6l12 12M18 6L6 18",
  ch: "M9 6l6 6-6 6",
  bk: "M15 18l-6-6 6-6",
  mic: "M12 2a3 3 0 00-3 3v6a3 3 0 006 0V5a3 3 0 00-3-3zM5 11a7 7 0 0014 0M12 18v4",
  srch: "M11 18a7 7 0 100-14 7 7 0 000 14zM21 21l-4.3-4.3",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  return (
    <svg className={`i ${className}`} viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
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

/**
 * Green header band of a page. Top-level pages show the logo (phones only, the menu has it on
 * computers); deeper pages a back link. `lift` = a card follows that overlaps the band.
 */
export function PageHeader({
  title,
  back,
  lift = false,
  children,
}: {
  title: ReactNode;
  back?: { href: string; label: string };
  lift?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className={`hero ${lift ? "" : "pl"}`}>
      {back ? (
        <div className="top">
          <Link href={back.href} className="bk">
            <Icon name="bk" />
            {back.label}
          </Link>
        </div>
      ) : (
        <div className="top lgo">
          <AppLogo badge={<BetaBadge className="!text-white/80" />} />
        </div>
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

/** Monogram: the initials in a pale green circle. */
export function Monogram({ name }: { name: string }) {
  return (
    <span className="av" aria-hidden="true">
      {initials(name)}
    </span>
  );
}
