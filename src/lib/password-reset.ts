import "server-only";
import { createHash } from "node:crypto";
import { db } from "./db";
import { randomToken } from "./tokens";
import { hashPassword } from "./password";
import { sendMessage } from "./messaging";
import { isDemoEmail } from "./demo";

export const RESET_TTL_MS = 60 * 60 * 1000;
/** Per e-mail address and per IP, per hour (D1, see db-rate-limit.ts). */
export const RESET_LIMITS = { perEmail: 3, perIp: 10, windowMs: 60 * 60 * 1000 } as const;

/** Only the hash is stored: a database leak does not give working links. */
export function resetTokenHash(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function resetLink(baseUrl: string, token: string): string {
  return `${baseUrl}/uj-jelszo?t=${encodeURIComponent(token)}`;
}

/**
 * Sends a reset link if the address belongs to a (non-demo) account. The caller shows the same
 * answer either way, so the form does not reveal who is registered.
 */
export async function requestPasswordReset(email: string, baseUrl: string, now = new Date()): Promise<{ sent: boolean }> {
  const user = await db.user.findUnique({ where: { email: email.trim().toLowerCase() }, select: { id: true, email: true } });
  if (!user || isDemoEmail(user.email)) return { sent: false };
  // one live link at a time
  await db.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } });
  const token = randomToken(32);
  await db.passwordResetToken.create({
    data: { id: resetTokenHash(token), userId: user.id, expiresAt: new Date(now.getTime() + RESET_TTL_MS) },
  });
  const res = await sendMessage({
    channel: "email",
    to: user.email,
    subject: "Új jelszó a SzakiAjánlathoz",
    text: [
      "Új jelszót kértél a SzakiAjánlathoz. Ezen a linken állíthatod be (1 óráig érvényes, egyszer használható):",
      "",
      resetLink(baseUrl, token),
      "",
      "Ha nem te kérted, nem kell tenned semmit, a jelszavad nem változik.",
    ].join("\n"),
  });
  if (!res.ok) console.error(`[password-reset] e-mail not sent: ${res.error}`);
  return { sent: res.ok };
}

/** Whether a link is still usable (for showing the form). */
export async function resetTokenValid(token: string, now = new Date()): Promise<boolean> {
  if (!token) return false;
  const row = await db.passwordResetToken.findUnique({ where: { id: resetTokenHash(token) } });
  return !!row && !row.usedAt && row.expiresAt > now;
}

/**
 * Sets the new password. The token is claimed with a conditional update (D1 has no transactions),
 * so a link works exactly once even if it is submitted twice at the same moment. Every session of
 * the user is deleted: whoever had the old password is logged out.
 */
export async function resetPassword(token: string, newPassword: string, now = new Date()): Promise<{ ok: true; userId: string } | { ok: false }> {
  if (!token) return { ok: false };
  const id = resetTokenHash(token);
  const claimed = await db.passwordResetToken.updateMany({
    where: { id, usedAt: null, expiresAt: { gt: now } },
    data: { usedAt: now },
  });
  if (claimed.count !== 1) return { ok: false };
  const row = await db.passwordResetToken.findUniqueOrThrow({ where: { id } });
  await db.user.update({ where: { id: row.userId }, data: { passwordHash: await hashPassword(newPassword) } });
  await db.session.deleteMany({ where: { userId: row.userId } });
  await db.passwordResetToken.deleteMany({ where: { userId: row.userId, id: { not: id } } });
  return { ok: true, userId: row.userId };
}
