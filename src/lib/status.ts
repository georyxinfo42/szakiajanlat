import type { QuoteStatus } from "./quote-number";

/**
 * Status flow:
 *   DRAFT --send--> SENT --customer opens--> OPENED --customer decides--> ACCEPTED | REJECTED
 * The tradesperson may also set any status by hand (e.g. the customer said yes on the phone).
 */

/** Status after the tradesperson sends/shares the quote. Already opened/decided quotes keep their status. */
export function statusAfterSend(current: string): QuoteStatus {
  return current === "DRAFT" ? "SENT" : (current as QuoteStatus);
}

/** Status after the customer opens the public link. Only SENT moves forward; drafts are treated as sent. */
export function statusAfterOpen(current: string): QuoteStatus {
  return current === "SENT" || current === "DRAFT" ? "OPENED" : (current as QuoteStatus);
}

/** The customer can decide only once, and only on a quote that was shared with them. */
export function canCustomerDecide(current: string): boolean {
  return current === "SENT" || current === "OPENED" || current === "DRAFT";
}

export function isDecided(current: string): boolean {
  return current === "ACCEPTED" || current === "REJECTED";
}

export const REMINDER_AFTER_DAYS = 3;

/** Suggest a reminder when the quote was sent ≥ 3 days ago and the customer has not decided yet. */
export function needsReminder(
  q: { status: string; sentAt: Date | null; reminderSentAt: Date | null },
  now: Date = new Date(),
): boolean {
  if (!(q.status === "SENT" || q.status === "OPENED")) return false;
  const since = q.reminderSentAt ?? q.sentAt;
  if (!since) return false;
  return now.getTime() - since.getTime() >= REMINDER_AFTER_DAYS * 24 * 60 * 60 * 1000;
}

/** Whole days elapsed since `d`. */
export function daysSince(d: Date, now: Date = new Date()): number {
  return Math.floor((now.getTime() - d.getTime()) / (24 * 60 * 60 * 1000));
}

function daysAgo(days: number): string {
  return days <= 0 ? "ma" : days === 1 ? "tegnap" : `${days} napja`;
}

/** One line under a waiting quote on the dashboard: "ma megnyitotta", "4 napja küldted". `late` = time to remind. */
export function waitingNote(
  q: { status: string; sentAt: Date | null; openedAt: Date | null; reminderSentAt: Date | null; createdAt: Date },
  now: Date = new Date(),
): { text: string; late: boolean } {
  const late = needsReminder(q, now);
  if (q.status === "OPENED" && q.openedAt) return { text: `${daysAgo(daysSince(q.openedAt, now))} megnyitotta`, late };
  if (q.reminderSentAt) return { text: `${daysAgo(daysSince(q.reminderSentAt, now))} emlékeztetted`, late };
  return { text: `${daysAgo(daysSince(q.sentAt ?? q.createdAt, now))} küldted`, late };
}
