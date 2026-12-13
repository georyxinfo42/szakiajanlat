import { createHash, randomBytes } from "node:crypto";

/** URL-safe random token (default 192 bits of entropy). */
export function randomToken(bytes = 24): string {
  return randomBytes(bytes).toString("base64url");
}

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}
