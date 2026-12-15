import { betaActive } from "@/lib/beta";

/** Small, faint "béta" next to the logo while the public beta runs. */
export function BetaBadge({ className = "" }: { className?: string }) {
  if (!betaActive()) return null;
  return <small className={`-ml-0.5 self-start pt-1 text-xs font-medium tracking-normal text-ink-500 ${className}`}>béta</small>;
}
