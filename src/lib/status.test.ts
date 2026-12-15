import { describe, it, expect } from "vitest";
import { canCustomerDecide, needsReminder, statusAfterOpen, statusAfterSend, waitingNote } from "./status";

describe("status transitions", () => {
  it("send moves DRAFT to SENT only", () => {
    expect(statusAfterSend("DRAFT")).toBe("SENT");
    expect(statusAfterSend("SENT")).toBe("SENT");
    expect(statusAfterSend("OPENED")).toBe("OPENED");
    expect(statusAfterSend("ACCEPTED")).toBe("ACCEPTED");
  });
  it("open moves SENT to OPENED and never regresses a decision", () => {
    expect(statusAfterOpen("SENT")).toBe("OPENED");
    expect(statusAfterOpen("OPENED")).toBe("OPENED");
    expect(statusAfterOpen("ACCEPTED")).toBe("ACCEPTED");
    expect(statusAfterOpen("REJECTED")).toBe("REJECTED");
  });
  it("customer can decide only once", () => {
    expect(canCustomerDecide("OPENED")).toBe(true);
    expect(canCustomerDecide("ACCEPTED")).toBe(false);
    expect(canCustomerDecide("REJECTED")).toBe(false);
  });
});

describe("needsReminder", () => {
  const now = new Date(2026, 5, 10, 12);
  const daysAgo = (d: number) => new Date(now.getTime() - d * 864e5);
  it("suggests a reminder after 3 days without answer", () => {
    expect(needsReminder({ status: "SENT", sentAt: daysAgo(3), reminderSentAt: null }, now)).toBe(true);
    expect(needsReminder({ status: "OPENED", sentAt: daysAgo(5), reminderSentAt: null }, now)).toBe(true);
  });
  it("not before 3 days", () => {
    expect(needsReminder({ status: "SENT", sentAt: daysAgo(2.9), reminderSentAt: null }, now)).toBe(false);
  });
  it("not for decided or draft quotes", () => {
    expect(needsReminder({ status: "ACCEPTED", sentAt: daysAgo(10), reminderSentAt: null }, now)).toBe(false);
    expect(needsReminder({ status: "DRAFT", sentAt: null, reminderSentAt: null }, now)).toBe(false);
  });
  it("waits another 3 days after a reminder", () => {
    expect(needsReminder({ status: "SENT", sentAt: daysAgo(10), reminderSentAt: daysAgo(1) }, now)).toBe(false);
    expect(needsReminder({ status: "SENT", sentAt: daysAgo(10), reminderSentAt: daysAgo(4) }, now)).toBe(true);
  });
});

describe("waiting line on the dashboard", () => {
  const now = new Date("2026-12-15T12:00:00Z");
  const ago = (d: number) => new Date(now.getTime() - d * 864e5);
  const q = (o: Partial<Parameters<typeof waitingNote>[0]>) =>
    waitingNote({ status: "SENT", sentAt: ago(0), openedAt: null, reminderSentAt: null, createdAt: ago(5), ...o }, now);
  it("says when it was sent or opened, and flags it when a reminder is due", () => {
    expect(q({})).toEqual({ text: "ma küldted", late: false });
    expect(q({ sentAt: ago(1) })).toEqual({ text: "tegnap küldted", late: false });
    expect(q({ sentAt: ago(4) })).toEqual({ text: "4 napja küldted", late: true });
    expect(q({ status: "OPENED", sentAt: ago(2), openedAt: ago(0) })).toEqual({ text: "ma megnyitotta", late: false });
    expect(q({ sentAt: ago(9), reminderSentAt: ago(1) })).toEqual({ text: "tegnap emlékeztetted", late: false });
  });
});
