import Link from "next/link";
import type { ReactNode } from "react";

/**
 * The mark: a green rounded square with a white speech bubble and a tick in it (said, and
 * accepted). Built on a 32 grid so it stays readable at 16 px. The same drawing is in
 * public/icons/icon.svg (favicon and app icons are rendered from it).
 */
export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <rect width="32" height="32" rx="8" fill="var(--lg-bg, #0b6b4b)" />
      <path
        fill="var(--lg-fg, #fff)"
        d="M11 6h10a6 6 0 0 1 6 6v5a6 6 0 0 1-6 6h-6l-5.2 4.3A.5.5 0 0 1 9 27v-4.4A6 6 0 0 1 5 17v-5a6 6 0 0 1 6-6z"
      />
      <path
        d="M11 14.6l3.6 3.6 6.6-7"
        fill="none"
        stroke="var(--lg-bg, #0b6b4b)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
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
