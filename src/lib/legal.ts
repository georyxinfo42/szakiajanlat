// Business data shown in the legal pages (ÁSZF, Adatkezelési tájékoztató, Adatfeldolgozási
// feltételek, Sütik, Impresszum). It comes from src/lib/seller.ts (one place to fill in); an empty
// field shows "[KITÖLTENDŐ]".
// DRAFT: the legal texts were written without a lawyer. Have them reviewed before the paid launch
// (PROGRESS.md, DEPLOY.md). Do not show the word "tervezet" to users (e2e/legal.spec.ts).
import { SELLER, sellerField } from "./seller";

const seat = [SELLER.postalCode, SELLER.city, SELLER.address].map((s) => s.trim()).filter(Boolean).join(" ");

export const PROVIDER = {
  name: sellerField(SELLER.name),
  seat: sellerField(seat),
  regNumber: sellerField(SELLER.regNumber),
  taxNumber: sellerField(SELLER.taxNumber),
  email: sellerField(SELLER.email),
  phone: sellerField(SELLER.phone),
} as const;

/** "Hatályos:" date of the current documents; changing it means the documents changed. */
export const LEGAL_EFFECTIVE_DATE = "2026. december 15.";

/** Version stored with the user's acceptance at registration and at checkout. */
export const TERMS_VERSION = "2026-12-15";

export const LEGAL_PAGES = [
  { href: "/aszf", label: "ÁSZF" },
  { href: "/adatkezeles", label: "Adatkezelés" },
  { href: "/adatfeldolgozas", label: "Adatfeldolgozás" },
  { href: "/sutik", label: "Sütik" },
  { href: "/impresszum", label: "Impresszum" },
] as const;
