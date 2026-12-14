import { createHmac } from "node:crypto";

export const MIN_SESSION_SECRET_LENGTH = 32;
const DEV_FALLBACK = "dev-only-session-secret--never-use-in-production";

/**
 * SESSION_SECRET (wrangler secret / environment variable; generate one with `npm run secret`).
 * Production refuses to start sessions without a strong one; development and tests fall back to a
 * fixed value so they work without setup.
 */
export function sessionSecret(env: Record<string, string | undefined> = process.env): string {
  const secret = env.SESSION_SECRET;
  if (secret !== undefined && secret !== "") {
    if (secret.length < MIN_SESSION_SECRET_LENGTH)
      throw new Error(`SESSION_SECRET túl rövid: legalább ${MIN_SESSION_SECRET_LENGTH} karakter kell (npm run secret).`);
    return secret;
  }
  if (env.NODE_ENV === "production")
    throw new Error("SESSION_SECRET nincs beállítva (Cloudflare: Settings → Variables and Secrets). Lásd DEPLOY.md.");
  return DEV_FALLBACK;
}

/**
 * DB id of a session: HMAC-SHA256 of the cookie token with SESSION_SECRET. The cookie holds the raw
 * random token; the database only this keyed hash, so a leaked database (or backup) cannot be turned
 * into working cookies, and cookies cannot be matched to rows without the secret.
 */
export function sessionIdFor(token: string, secret = sessionSecret()): string {
  return createHmac("sha256", secret).update(token).digest("hex");
}
