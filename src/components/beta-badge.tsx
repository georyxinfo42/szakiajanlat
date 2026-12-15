import { betaActive } from "@/lib/beta";

/** Small "BÉTA" pill shown next to the logo while the public beta runs. */
export function BetaBadge({ className = "" }: { className?: string }) {
  if (!betaActive()) return null;
  return (
    <span
      className={`inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 align-middle text-xs font-bold tracking-wide text-amber-900 ring-1 ring-amber-300 ${className}`}
      title="Nyilvános béta: ingyenesen kipróbálható, még javítunk rajta"
    >
      BÉTA
    </span>
  );
}
