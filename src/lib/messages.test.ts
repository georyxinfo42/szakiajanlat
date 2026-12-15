import { describe, expect, it } from "vitest";
import { quoteReminderMessage, quoteShareMessage } from "./messages";

describe("customer messages", () => {
  it("carry the link and the sender, without exclamation marks", () => {
    const a = quoteShareMessage({ customerName: "Nagy Anna", title: "Fürdőszoba", link: "https://x/a/t", seller: "Kovács Burkolás" });
    const b = quoteReminderMessage({ number: "2026/0042", link: "https://x/a/t", seller: "Kovács Burkolás" });
    expect(a).toContain("Kedves Nagy Anna,");
    expect(b).toContain("Tisztelt Ügyfelünk,");
    for (const m of [a, b]) {
      expect(m).toContain("https://x/a/t");
      expect(m).toContain("Üdvözlettel: Kovács Burkolás");
      expect(m).not.toContain("!");
    }
  });
});
