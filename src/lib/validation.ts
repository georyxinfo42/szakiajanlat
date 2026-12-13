/** Hungarian tax number: 8 digits - 1 digit - 2 digits (e.g. 12345678-1-42). Returns normalized or null. */
export function normalizeTaxNumber(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  if (digits.length !== 11) return null;
  return `${digits.slice(0, 8)}-${digits.slice(8, 9)}-${digits.slice(9)}`;
}

/** Light phone normalization: keeps +, digits and spaces. Accepts 7–15 digits. */
export function isValidPhone(input: string): boolean {
  const digits = input.replace(/\D/g, "");
  return /^[+\d\s()/-]+$/.test(input) && digits.length >= 7 && digits.length <= 15;
}

export const VAT_MODES = [
  { id: "AFA27", label: "27% ÁFA" },
  { id: "AAM", label: "Alanyi adómentes (AAM)" },
  { id: "OTHER", label: "Egyéb ÁFA-kulcs" },
] as const;

export type VatMode = (typeof VAT_MODES)[number]["id"];

export function isVatMode(v: string): v is VatMode {
  return VAT_MODES.some((m) => m.id === v);
}

/** Effective VAT rate for a mode. */
export function vatRateFor(mode: string, otherRate: number): number {
  if (mode === "AAM") return 0;
  if (mode === "AFA27") return 27;
  return otherRate;
}
