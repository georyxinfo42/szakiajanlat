// The ONLY place for plans and prices. The landing page, the subscription page, the Stripe setup
// script (scripts/stripe-setup.mjs imports this file through tsx), the checkout
// and the invoices all use these numbers.
import { roundHuf } from "./calc";
import { SELLER } from "./seller";

export type PlanId = "BASIC" | "PRO";

export type Plan = {
  id: PlanId;
  name: string;
  /** net monthly price, whole Ft */
  netHuf: number;
  /** Stripe Price lookup_key (created by `npm run stripe:setup`) */
  lookupKey: string;
  features: string[];
};

export const PLANS: Record<PlanId, Plan> = {
  BASIC: {
    id: "BASIC",
    name: "Alap",
    netHuf: 4990,
    lookupKey: "szakiajanlat_basic_monthly",
    features: ["Korlátlan árajánlat és PDF", "Diktálás, ügyfél-link, értesítések", "Ügyfelek, járművek, műszaki vizsga emlékeztető"],
  },
  PRO: {
    id: "PRO",
    name: "Kalkulátor",
    netHuf: 9900,
    lookupKey: "szakiajanlat_pro_monthly",
    features: ["Minden, ami az Alap csomagban", "Saját árkalkulátor link az ügyfeleknek", "Érdeklődők listája, ajánlat egy gombbal"],
  },
};

export const PLAN_IDS = Object.keys(PLANS) as PlanId[];

export function isPlanId(v: unknown): v is PlanId {
  return v === "BASIC" || v === "PRO";
}

/** Higher plan first in comparisons: PRO > BASIC. */
export function planRank(p: PlanId): number {
  return p === "PRO" ? 2 : 1;
}

/** VAT of the service fee: the operator's VAT status (seller.ts), 27% by default. */
export function serviceVatRate(vat: "27" | "AAM" = SELLER.vat): number {
  return vat === "AAM" ? 0 : 27;
}

/** Gross monthly price in whole Ft: roundHuf(net × 1.27), or the net price when the operator is AAM. */
export function planGrossHuf(plan: PlanId, vat: "27" | "AAM" = SELLER.vat): number {
  const net = PLANS[plan].netHuf;
  return vat === "AAM" ? net : roundHuf(net * 1.27);
}

/** Net / VAT / gross split of a gross amount actually paid (the invoice must match the charge). */
export function splitGross(grossHuf: number, vat: "27" | "AAM" = SELLER.vat) {
  if (vat === "AAM") return { netHuf: grossHuf, vatHuf: 0, grossHuf };
  const netHuf = roundHuf(grossHuf / 1.27);
  return { netHuf, vatHuf: grossHuf - netHuf, grossHuf };
}
