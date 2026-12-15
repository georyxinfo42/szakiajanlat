import { betaActive } from "@/lib/beta";

/** Small "béta" word next to the logo while the public beta runs. */
export function BetaBadge({ className = "" }: { className?: string }) {
  if (!betaActive()) return null;
  return (
    <small className={`ml-1.5 shrink-0 align-baseline text-sm font-medium tracking-normal ${className}`}>béta</small>
  );
}
