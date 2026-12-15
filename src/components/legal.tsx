import Link from "next/link";
import type { ReactNode } from "react";
import { LEGAL_EFFECTIVE_DATE, LEGAL_PAGES } from "@/lib/legal";

/** Footer links to the legal pages (landing page, app, login, customer link page). */
export function LegalLinks({ className = "" }: { className?: string }) {
  return (
    <nav
      aria-label="Jogi információk"
      className={`flex flex-wrap gap-x-5 gap-y-1 text-[15px] text-ink-500 ${className}`}
    >
      {LEGAL_PAGES.map((p) => (
        <Link
          key={p.href}
          href={p.href}
          className="inline-flex min-h-11 items-center underline-offset-4 hover:text-ink-900 hover:underline"
        >
          {p.label}
        </Link>
      ))}
    </nav>
  );
}

export function LegalDoc({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <article className="legal space-y-4 text-base leading-relaxed text-ink-800">
      <header>
        <h1 className="text-2xl font-bold text-ink-900">{title}</h1>
        <p className="mt-1 text-sm text-ink-500">
          Hatályos: {LEGAL_EFFECTIVE_DATE}
        </p>
      </header>
      {children}
    </article>
  );
}

export function Section({
  n,
  title,
  children,
}: {
  n: number | string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-2">
      <h2 className="pt-2 text-lg font-bold text-ink-900">
        {n}. {title}
      </h2>
      {children}
    </section>
  );
}

export function List({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-1 pl-6">{children}</ul>;
}
