import "server-only";
import { db } from "./db";

/**
 * Rate limit counted in the database, so it holds across Workers isolates (the in-memory
 * lib/rate-limit.ts does not). Counts one attempt for `key`; ok=false once `limit` attempts were
 * made within `windowMs`. A refused attempt is not recorded (it cannot push the window further).
 */
export async function hitDbLimit(key: string, limit: number, windowMs: number, now = new Date()) {
  const since = new Date(now.getTime() - windowMs);
  const count = await db.rateLimitEvent.count({ where: { key, createdAt: { gt: since } } });
  if (count >= limit) return { ok: false };
  await db.rateLimitEvent.create({ data: { key, createdAt: now } });
  // housekeeping: this key's old rows (cheap, indexed)
  await db.rateLimitEvent.deleteMany({ where: { key, createdAt: { lt: new Date(now.getTime() - Math.max(windowMs, 24 * 3600_000)) } } });
  return { ok: true };
}
