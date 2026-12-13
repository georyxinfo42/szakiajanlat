import Link from "next/link";
import type { ReactNode } from "react";

/** Centered message card for error / not-found / empty screens. */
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
    <section
      className="card mx-auto my-6 max-w-md space-y-3 py-8 text-center"
      role={tone === "error" ? "alert" : undefined}
    >
      <div
        aria-hidden
        className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full text-2xl font-bold ${
          tone === "error" ? "bg-red-50 text-red-600" : "bg-brand-50 text-brand-600"
        }`}
      >
        {tone === "error" ? "!" : "?"}
      </div>
      <h1 className="text-xl font-bold">{title}</h1>
      {children && <div className="text-base text-ink-700">{children}</div>}
      {actions && <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-center">{actions}</div>}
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
      <div className="h-8 w-1/2 rounded-lg bg-slate-200" />
      <div className="h-12 w-full rounded-xl bg-slate-200" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="card space-y-2">
          <div className="h-5 w-2/3 rounded bg-slate-200" />
          <div className="h-4 w-1/3 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}
