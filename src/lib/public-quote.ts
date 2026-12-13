import "server-only";
import { db } from "./db";
import { canCustomerDecide, statusAfterOpen } from "./status";
import { notify } from "./notifications";
import { sendMessage } from "./messaging";
import { formatHuf } from "./format";
import { totalsOf } from "./quotes";

/** Public tokens are 32 chars of base64url; reject anything else before touching the DB. */
export function isValidToken(token: string): boolean {
  return /^[A-Za-z0-9_-]{20,64}$/.test(token);
}

export async function getPublicQuote(token: string) {
  if (!isValidToken(token)) return null;
  return db.quote.findUnique({
    where: { publicToken: token },
    include: {
      items: { orderBy: { sortOrder: "asc" } },
      customer: true,
      vehicle: true,
      user: true,
    },
  });
}

export function isExpired(validUntil: Date | null, now = new Date()): boolean {
  if (!validUntil) return false;
  const end = new Date(validUntil);
  end.setHours(23, 59, 59, 999);
  return end < now;
}

/** First open by the customer: timestamp, SENT -> OPENED, notify the tradesperson. Idempotent. */
export async function recordQuoteOpened(token: string) {
  const q = await getPublicQuote(token);
  if (!q || q.openedAt) return;
  await db.quote.update({
    where: { id: q.id },
    data: { openedAt: new Date(), status: statusAfterOpen(q.status), sentAt: q.sentAt ?? new Date() },
  });
  const who = q.customer?.name ?? "Az ügyfél";
  await notify(q.userId, {
    type: "QUOTE_OPENED",
    message: `${who} megnyitotta a(z) ${q.number} ajánlatot.`,
    link: `/app/ajanlatok/${q.id}`,
    key: `open:${q.id}`,
  });
}

export type DecisionResult = { ok: true; status: "ACCEPTED" | "REJECTED" } | { ok: false; message: string };

export async function decidePublicQuote(
  token: string,
  decision: "ACCEPTED" | "REJECTED",
  comment: string,
): Promise<DecisionResult> {
  const q = await getPublicQuote(token);
  if (!q) return { ok: false, message: "Az ajánlat nem található." };
  if (!canCustomerDecide(q.status)) return { ok: false, message: "Erre az ajánlatra már válaszolt." };
  if (decision === "ACCEPTED" && isExpired(q.validUntil))
    return { ok: false, message: "Az ajánlat érvényessége lejárt. Kérjen új ajánlatot a szakembertől." };

  const now = new Date();
  // conditional update guards against double submits / races
  const res = await db.quote.updateMany({
    where: { id: q.id, status: { in: ["DRAFT", "SENT", "OPENED"] } },
    data: {
      status: decision,
      decidedAt: now,
      customerComment: comment.slice(0, 1000),
      openedAt: q.openedAt ?? now,
      sentAt: q.sentAt ?? now,
    },
  });
  if (res.count === 0) return { ok: false, message: "Erre az ajánlatra már válaszolt." };

  const who = q.customer?.name ?? "Az ügyfél";
  const verb = decision === "ACCEPTED" ? "ELFOGADTA" : "elutasította";
  const total = formatHuf(totalsOf(q).gross);
  const message = `${who} ${verb} a(z) ${q.number} ajánlatot (${total}).${comment ? ` Megjegyzés: „${comment.slice(0, 200)}”` : ""}`;
  await notify(q.userId, {
    type: decision === "ACCEPTED" ? "QUOTE_ACCEPTED" : "QUOTE_REJECTED",
    message,
    link: `/app/ajanlatok/${q.id}`,
    key: `decision:${q.id}`,
  });
  await sendMessage({
    channel: "email",
    to: q.user.email,
    subject: `${q.number}: ${decision === "ACCEPTED" ? "elfogadva" : "elutasítva"}`,
    text: message,
  });
  return { ok: true, status: decision };
}
