import "server-only";

/**
 * Cloudflare Turnstile (robot check). Both keys must be set to use it; without them the honeypot
 * field and the database rate limit protect the forms. For local testing Cloudflare publishes
 * keys that always pass: site 1x00000000000000000000AA, secret 1x0000000000000000000000000000000AA.
 */
export function turnstileSiteKey(env: Record<string, string | undefined> = process.env): string | null {
  return env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY ? env.TURNSTILE_SITE_KEY : null;
}

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/** Server-side check of the widget's token. true when Turnstile is not configured. */
export async function verifyTurnstile(
  token: string,
  ip: string,
  env: Record<string, string | undefined> = process.env,
  fetchFn: typeof fetch = fetch,
): Promise<boolean> {
  const secret = env.TURNSTILE_SECRET_KEY;
  if (!secret || !env.TURNSTILE_SITE_KEY) return true;
  if (!token) return false;
  try {
    const res = await fetchFn(VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ secret, response: token, remoteip: ip === "unknown" ? undefined : ip }),
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch (e) {
    console.error("[turnstile] verify failed", e);
    return false;
  }
}
