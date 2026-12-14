// Business data shown in the legal pages (ÁSZF, Adatkezelési tájékoztató, Adatfeldolgozási
// feltételek, Sütik). Fill in the bracketed placeholders here, in one place, before the public launch.
export const PROVIDER = {
  name: "[SZOLGÁLTATÓ NEVE]",
  seat: "[SZÉKHELY]",
  regNumber: "[CÉGJEGYZÉKSZÁM VAGY NYILVÁNTARTÁSI SZÁM]",
  taxNumber: "[ADÓSZÁM]",
  email: "[E-MAIL]",
  phone: "[TELEFONSZÁM]",
} as const;

/** "Hatályos:" date of the current documents; changing it means the documents changed. */
export const LEGAL_EFFECTIVE_DATE = "2026. december 15.";

/** Version stored with the user's acceptance at registration (User.termsVersion). */
export const TERMS_VERSION = "2026-12-15";

export const LEGAL_PAGES = [
  { href: "/aszf", label: "ÁSZF" },
  { href: "/adatkezeles", label: "Adatkezelési tájékoztató" },
  { href: "/adatfeldolgozas", label: "Adatfeldolgozási feltételek" },
  { href: "/sutik", label: "Sütik" },
] as const;
