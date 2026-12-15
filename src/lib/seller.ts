// The operator (the company selling SzakiAjánlat subscriptions): shown on the legal pages and the
// imprint, and used on invoices. Deliberately EMPTY until the owner fills it in; nothing is invented.
// While name and email are empty, production refuses to collect personal data on public calculators
// (src/lib/calculator/public.ts) and legal pages show "[KITÖLTENDŐ]".
export const SELLER = {
  /** company or sole trader name */
  name: "",
  postalCode: "",
  city: "",
  address: "",
  /** Hungarian tax number, 12345678-1-42 */
  taxNumber: "",
  /** company registration number or sole trader registry number */
  regNumber: "",
  email: "",
  phone: "",
  /** hosting provider etc. for the imprint are listed on the page itself */
  /** VAT status of the subscription fee: "27" (default, matches "+ ÁFA" on the landing page) or "AAM" */
  vat: "27" as "27" | "AAM",
};

/** Placeholder on legal pages while a field is empty. */
export const TO_FILL = "[KITÖLTENDŐ]";

export function sellerField(v: string): string {
  return v.trim() || TO_FILL;
}

/** Name and email are the minimum for collecting customers' personal data on our behalf. */
export function sellerIsComplete(s: { name: string; email: string } = SELLER): boolean {
  return !!s.name.trim() && !!s.email.trim();
}
