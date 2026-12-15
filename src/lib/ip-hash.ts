import "server-only";
import { createHmac } from "node:crypto";
import { sessionSecret } from "./session-secret";

/** Keyed hash of the client IP: lets us count requests per visitor without storing the IP itself. */
export function ipHash(ip: string): string {
  return createHmac("sha256", sessionSecret()).update(`ip:${ip}`).digest("hex").slice(0, 32);
}
