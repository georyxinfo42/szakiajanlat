import { describe, it, expect } from "vitest";
import { isValidPhone, normalizeTaxNumber, vatRateFor } from "./validation";

describe("normalizeTaxNumber", () => {
  it("formats 11 digits", () => {
    expect(normalizeTaxNumber("12345678112")).toBe("12345678-1-12");
    expect(normalizeTaxNumber("12345678-1-12")).toBe("12345678-1-12");
  });
  it("rejects wrong length", () => {
    expect(normalizeTaxNumber("1234")).toBeNull();
  });
});

describe("isValidPhone", () => {
  it("accepts Hungarian formats", () => {
    expect(isValidPhone("+36 30 123 4567")).toBe(true);
    expect(isValidPhone("06-30/123-4567")).toBe(true);
  });
  it("rejects junk", () => {
    expect(isValidPhone("abc")).toBe(false);
    expect(isValidPhone("12")).toBe(false);
  });
});

describe("vatRateFor", () => {
  it("returns the effective rate", () => {
    expect(vatRateFor("AFA27", 5)).toBe(27);
    expect(vatRateFor("AAM", 27)).toBe(0);
    expect(vatRateFor("OTHER", 18)).toBe(18);
  });
});
