/**
 * Free public beta. While true:
 * - a "BÉTA" label is shown next to the logo (landing page, login/registration, app header);
 * - nobody's access expires: the 14-day trial and the subscription are not enforced,
 *   and the checkout is switched off, matching "Próbáld ki ingyen a béta alatt".
 * Ending the beta is its own commit on the `eles-inditas` branch (BETA = false, landing page texts,
 * and a one-off SQL that gives existing users a grace period), because customers were promised
 * advance notice.
 */
export const BETA = true;

/**
 * Developer switch for trying the trial, expiry and payments locally while BETA is still true:
 * DEV_BETA_OFF=1 in .env. Has no effect in production builds.
 */
export function betaActive(env: Record<string, string | undefined> = process.env): boolean {
  if (!BETA) return false;
  return !(env.NODE_ENV !== "production" && env.DEV_BETA_OFF === "1");
}
