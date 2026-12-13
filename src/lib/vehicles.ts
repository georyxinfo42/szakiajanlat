export const INSPECTION_REMINDER_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;

export type InspectionStatus = "none" | "ok" | "due" | "expired";

/** Whole days from `now` until `expiry` (negative when past). */
export function daysUntil(expiry: Date, now: Date = new Date()): number {
  const a = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const b = Date.UTC(expiry.getFullYear(), expiry.getMonth(), expiry.getDate());
  return Math.round((b - a) / DAY);
}

export function inspectionStatus(expiry: Date | null | undefined, now: Date = new Date()): InspectionStatus {
  if (!expiry) return "none";
  const d = daysUntil(expiry, now);
  if (d < 0) return "expired";
  if (d <= INSPECTION_REMINDER_DAYS) return "due";
  return "ok";
}

/**
 * Normalizes a Hungarian license plate: upper-case, single dash before the digits.
 * "abc123" -> "ABC-123", "aa bb 123" -> "AA BB-123". Unknown formats are just upper-cased.
 */
export function normalizePlate(input: string): string {
  const s = input.toUpperCase().replace(/\s+/g, " ").trim();
  const compact = s.replace(/[\s-]/g, "");
  let m = compact.match(/^([A-Z]{3})(\d{3})$/);
  if (m) return `${m[1]}-${m[2]}`;
  m = compact.match(/^([A-Z]{2})([A-Z]{2})(\d{3})$/);
  if (m) return `${m[1]} ${m[2]}-${m[3]}`;
  return s;
}

export function inspectionReminderText(opts: {
  customerName: string;
  plate: string;
  expiry: string;
  businessName: string;
  phone: string;
  expired?: boolean;
}): string {
  return (
    `Kedves ${opts.customerName}! Emlékeztetjük, hogy a(z) ${opts.plate} rendszámú autó műszaki vizsgája ` +
    `${opts.expiry} napon ${opts.expired ? "lejárt" : "lejár"}. Szívesen felkészítjük a vizsgára` +
    (opts.phone ? ` – hívjon bizalommal: ${opts.phone}. ` : ". ") +
    `Üdvözlettel: ${opts.businessName}`
  );
}
