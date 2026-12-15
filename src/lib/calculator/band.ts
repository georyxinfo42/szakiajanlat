import { formatHuf, groupThousands } from "../format";

/** A band wider than this ratio is not shown as a range (it would look like a guess). */
export const WIDE_BAND_RATIO = 2.5;

export type BandDisplay = { kind: "exact" | "range" | "from"; text: string };

/**
 * How a price band is shown to the customer:
 * - min === max: "kb. 120 000 Ft"
 * - max > 2.5 × min: "120 000 Ft-tól, a pontos ár felmérés után derül ki"
 * - otherwise: "120 000 és 180 000 Ft között" (house style: no dash between the numbers)
 */
export function bandDisplay(min: number, max: number): BandDisplay {
  if (min === max) return { kind: "exact", text: `kb. ${formatHuf(min)}` };
  if (max > WIDE_BAND_RATIO * min)
    return { kind: "from", text: `${formatHuf(min)}-tól, a pontos ár felmérés után derül ki` };
  return { kind: "range", text: `${groupThousands(min)} és ${formatHuf(max)} között` };
}
