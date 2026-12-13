import { describe, it, expect } from "vitest";
import { daysUntil, inspectionStatus, normalizePlate } from "./vehicles";

const now = new Date(2026, 5, 1, 15, 0);

describe("inspectionStatus", () => {
  it("is none without date", () => expect(inspectionStatus(null, now)).toBe("none"));
  it("is ok when more than 30 days away", () => expect(inspectionStatus(new Date(2026, 6, 15), now)).toBe("ok"));
  it("is due within 30 days (inclusive)", () => {
    expect(inspectionStatus(new Date(2026, 6, 1), now)).toBe("due");
    expect(inspectionStatus(new Date(2026, 5, 1), now)).toBe("due");
  });
  it("is expired in the past", () => expect(inspectionStatus(new Date(2026, 4, 31), now)).toBe("expired"));
  it("counts calendar days regardless of time", () => {
    expect(daysUntil(new Date(2026, 5, 2, 1, 0), now)).toBe(1);
  });
});

describe("normalizePlate", () => {
  it("formats old style plates", () => {
    expect(normalizePlate("abc123")).toBe("ABC-123");
    expect(normalizePlate("ABC 123")).toBe("ABC-123");
  });
  it("formats new style plates", () => {
    expect(normalizePlate("aa bb 123")).toBe("AA BB-123");
    expect(normalizePlate("AABB-123")).toBe("AA BB-123");
  });
  it("keeps unknown formats upper-cased", () => {
    expect(normalizePlate("m 12345")).toBe("M 12345");
  });
});

import { inspectionReminderText } from "./vehicles";
describe("inspectionReminderText", () => {
  it("omits the phone sentence when there is no phone", () => {
    const t = inspectionReminderText({ customerName: "Péter", plate: "ABC-123", expiry: "2026.12.23.", businessName: "Sanyi", phone: "" });
    expect(t).not.toContain("bizalommal");
    expect(t).toContain("ABC-123");
  });
});

describe("inspectionReminderText – expired", () => {
  it("uses past tense when already expired", () => {
    const t = inspectionReminderText({ customerName: "Péter", plate: "ABC-123", expiry: "2026.01.10.", businessName: "Szerviz", phone: "", expired: true });
    expect(t).toContain("napon lejárt.");
  });
});
