import Link from "next/link";
import type { ReactNode } from "react";

/**
 * The mark: an orange rounded square with three black rows, the last one longer and heavier,
 * like the rule above the total on a quote. Built on a 32 grid so it stays readable at 16 px.
 * The same drawing is in public/icons/icon.svg (favicon and app icons are rendered from it).
 */
export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <rect width="32" height="32" rx="8" fill="#ff6a13" />
      <rect x="7" y="7.5" width="11" height="3.5" rx="1" fill="#161616" />
      <rect x="7" y="13.5" width="14" height="3.5" rx="1" fill="#161616" />
      <rect x="7" y="20" width="18" height="5.5" rx="1.25" fill="#161616" />
    </svg>
  );
}

/** Mark + wordmark, always top left. Children go after the name (the small "béta" word). */
export function Logo({ href = "/", children }: { href?: string; children?: ReactNode }) {
  return (
    <Link href={href} className="group inline-flex min-h-11 shrink-0 items-center gap-2 md:gap-2.5" aria-label="SzakiAjánlat, kezdőlap">
      <LogoMark className="h-[34px] w-[34px] shrink-0 transition-transform duration-200 ease-out group-active:scale-95 md:h-10 md:w-10" />
      <span className="display text-[20px] leading-none whitespace-nowrap md:text-[24px]">SzakiAjánlat</span>
      {children}
    </Link>
  );
}
