export type StatsQuote = {
  status: string;
  sentAt: Date | null;
  createdAt: Date;
  gross: number;
};

export type QuoteStats = {
  sent: number;
  accepted: number;
  rejected: number;
  pending: number;
  /** accepted / sent, 0..100 rounded; null when nothing was sent */
  acceptanceRate: number | null;
  sentValue: number;
  acceptedValue: number;
};

export type StatsPeriod = "honap" | "ev" | "mind";

export function periodStart(period: StatsPeriod, now: Date = new Date()): Date | null {
  if (period === "honap") return new Date(now.getFullYear(), now.getMonth(), 1);
  if (period === "ev") return new Date(now.getFullYear(), 0, 1);
  return null;
}

/** Sent = anything that left draft state; counted by the date it was sent (or created, for manual status changes). */
export function computeStats(quotes: StatsQuote[], since: Date | null): QuoteStats {
  const s: QuoteStats = { sent: 0, accepted: 0, rejected: 0, pending: 0, acceptanceRate: null, sentValue: 0, acceptedValue: 0 };
  for (const q of quotes) {
    if (q.status === "DRAFT") continue;
    const at = q.sentAt ?? q.createdAt;
    if (since && at < since) continue;
    s.sent++;
    s.sentValue += q.gross;
    if (q.status === "ACCEPTED") {
      s.accepted++;
      s.acceptedValue += q.gross;
    } else if (q.status === "REJECTED") s.rejected++;
    else s.pending++;
  }
  s.acceptanceRate = s.sent ? Math.round((s.accepted / s.sent) * 100) : null;
  return s;
}
