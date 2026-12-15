import Link from "next/link";
import type { ReactNode } from "react";

/** Message for error / not-found / empty screens: a heading, one line, the way out. */
export function StateMessage({
  title,
  children,
  actions,
  tone = "neutral",
}: {
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
  tone?: "neutral" | "error";
}) {
  return (
    <section className="mx-auto my-8 max-w-md space-y-3" role={tone === "error" ? "alert" : undefined}>
      <h1 className={`page-title ${tone === "error" ? "text-bad" : ""}`}>{title}</h1>
      {children && <div className="text-base text-ink-700">{children}</div>}
      {actions && <div className="flex flex-col gap-2 pt-2 sm:flex-row">{actions}</div>}
    </section>
  );
}

export function HomeLink({ href = "/app", label = "Vissza a főoldalra" }: { href?: string; label?: string }) {
  return (
    <Link href={href} className="btn-secondary">
      {label}
    </Link>
  );
}

/** Generic skeleton shown while an /app page loads. */
export function PageSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="animate-pulse space-y-4" aria-busy="true" aria-live="polite">
      <span className="sr-only">Betöltés…</span>
      <div className="h-8 w-1/2 rounded bg-field" />
      <div className="h-12 w-full rounded-xl bg-field" />
      <div className="rows">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="space-y-2 py-3">
            <div className="h-5 w-2/3 rounded bg-field" />
            <div className="h-4 w-1/3 rounded bg-field" />
          </div>
        ))}
      </div>
    </div>
  );
}
