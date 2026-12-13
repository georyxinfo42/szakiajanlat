import "server-only";
import { headers } from "next/headers";

/** Public base URL: APP_URL if set, otherwise derived from the request host. */
export async function getBaseUrl(): Promise<string> {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export function customerLink(base: string, token: string): string {
  return `${base}/a/${token}`;
}
