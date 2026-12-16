import { describe, expect, it } from "vitest";
import { categoryForNewItem, OWN_GROUP } from "./catalog-groups";

describe("categoryForNewItem", () => {
  it("keeps a default group of the trade", () => {
    expect(categoryForNewItem("Burkolás", "burkolo", [])).toBe("Burkolás");
    expect(categoryForNewItem("Alkatrészek", "autoszerelo", [])).toBe("Alkatrészek");
  });
  it("keeps a group the tradesperson already has", () => {
    expect(categoryForNewItem("Medence", "burkolo", ["", "Medence"])).toBe("Medence");
  });
  it("no group or the own group = own items", () => {
    expect(categoryForNewItem("", "burkolo", [])).toBe("");
    expect(categoryForNewItem("  ", "burkolo", [])).toBe("");
    expect(categoryForNewItem(OWN_GROUP, "burkolo", [])).toBe("");
  });
  it("refuses an unknown group name", () => {
    expect(categoryForNewItem("Fék", "burkolo", [])).toBeNull();
    expect(categoryForNewItem("<script>", "burkolo", ["Burkolás"])).toBeNull();
  });
});
