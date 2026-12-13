import { describe, it, expect } from "vitest";
import { formatDate, formatHuf, formatQty, parseHuNumber } from "./format";

const nb = (s: string) => s.replace(/ /g, " ");

describe("formatHuf", () => {
  it("groups thousands with spaces", () => {
    expect(formatHuf(1234567)).toBe(nb("1 234 567 Ft"));
    expect(formatHuf(999)).toBe(nb("999 Ft"));
    expect(formatHuf(0)).toBe(nb("0 Ft"));
    expect(formatHuf(-15000)).toBe(nb("-15 000 Ft"));
  });
  it("rounds to whole forints", () => {
    expect(formatHuf(1000.6)).toBe(nb("1 001 Ft"));
  });
});

describe("formatDate", () => {
  it("uses YYYY.MM.DD.", () => {
    expect(formatDate(new Date(2026, 2, 5))).toBe("2026.03.05.");
  });
  it("handles empty", () => {
    expect(formatDate(null)).toBe("");
  });
});

describe("formatQty / parseHuNumber", () => {
  it("uses decimal comma", () => {
    expect(formatQty(12.5)).toBe("12,5");
    expect(formatQty(1200)).toBe(nb("1 200"));
  });
  it("parses Hungarian numbers", () => {
    expect(parseHuNumber("12,5")).toBe(12.5);
    expect(parseHuNumber("1 200")).toBe(1200);
    expect(Number.isNaN(parseHuNumber("abc"))).toBe(true);
  });
});
