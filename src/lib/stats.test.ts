import { describe, it, expect } from "vitest";
import { computeStats, periodStart } from "./stats";

const d = (s: string) => new Date(s);
const quotes = [
  { status: "DRAFT", sentAt: null, createdAt: d("2026-06-10"), gross: 999 },
  { status: "SENT", sentAt: d("2026-06-02"), createdAt: d("2026-06-01"), gross: 100_000 },
  { status: "OPENED", sentAt: d("2026-06-03"), createdAt: d("2026-06-01"), gross: 50_000 },
  { status: "ACCEPTED", sentAt: d("2026-06-05"), createdAt: d("2026-06-04"), gross: 200_000 },
  { status: "REJECTED", sentAt: d("2026-05-20"), createdAt: d("2026-05-20"), gross: 80_000 },
  { status: "ACCEPTED", sentAt: null, createdAt: d("2026-01-15"), gross: 30_000 },
];

describe("computeStats", () => {
  it("counts everything except drafts", () => {
    const s = computeStats(quotes, null);
    expect(s).toEqual({
      sent: 5,
      accepted: 2,
      rejected: 1,
      pending: 2,
      acceptanceRate: 40,
      sentValue: 460_000,
      acceptedValue: 230_000,
    });
  });
  it("filters by period start using sent date", () => {
    const s = computeStats(quotes, d("2026-06-01"));
    expect(s.sent).toBe(3);
    expect(s.accepted).toBe(1);
    expect(s.acceptanceRate).toBe(33);
  });
  it("no sent quotes -> rate null", () => {
    expect(computeStats([], null).acceptanceRate).toBeNull();
  });
  it("period starts", () => {
    const now = new Date(2026, 5, 15);
    expect(periodStart("honap", now)).toEqual(new Date(2026, 5, 1));
    expect(periodStart("ev", now)).toEqual(new Date(2026, 0, 1));
    expect(periodStart("mind", now)).toBeNull();
  });
});
