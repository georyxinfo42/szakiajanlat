/**
 * Free public beta. While true:
 * - a "BÉTA" label is shown next to the logo (landing page, login/registration, app header);
 * - nobody's access expires: the 14-day trial and the subscription are not enforced,
 *   and the (test-only) checkout is switched off, matching "Próbáld ki ingyen a béta alatt".
 * Ending the beta: set to false (existing users then fall back to their stored trial/subscription dates,
 * so extend those first, e.g. `UPDATE "User" SET "trialEndsAt" = ...`, if they should get a grace period).
 */
export const BETA = true;
