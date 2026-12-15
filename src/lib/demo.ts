/** Public demo accounts created by `npm run db:seed` (fictional people and companies). */
export const DEMO_ACCOUNTS = {
  burkolo: "burkolo@demo.szakiajanlat.hu",
  autoszerelo: "szerelo@demo.szakiajanlat.hu",
} as const;

export const DEMO_PASSWORD = "demo1234";

export type DemoAccount = keyof typeof DEMO_ACCOUNTS;

/** Demo accounts have a public password: they must not pay, send e-mail or collect real data. */
export function isDemoEmail(email: string): boolean {
  return email.trim().toLowerCase().endsWith("@demo.szakiajanlat.hu");
}
