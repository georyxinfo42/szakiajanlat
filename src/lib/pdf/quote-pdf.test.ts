import { describe, it, expect } from "vitest";
import { pdfFileName, renderQuotePdf } from "./quote-pdf";

describe("quote PDF", () => {
  it("builds a file name from the quote number", () => {
    expect(pdfFileName("2026/0001")).toBe("arajanlat-2026-0001.pdf");
  });

  it("renders a valid PDF with Hungarian text", async () => {
    const buf = await renderQuotePdf({
      number: "2026/0001",
      title: "Fürdőszoba felújítás – ő, ű, Ő, Ű",
      createdAt: new Date(2026, 0, 5),
      validUntil: new Date(2026, 1, 4),
      notes: "Az anyagot a megrendelő biztosítja.",
      discountPercent: 5,
      vatMode: "AFA27",
      vatRate: 27,
      odometerKm: null,
      items: [{ name: "Hidegburkolás", unit: "m²", quantity: 12.5, materialUnitPrice: 0, laborUnitPrice: 9500 }],
      customer: { name: "Kovács Győző", phone: "+36 30 111 2222", email: "", address: "Budapest" },
      vehicle: null,
      seller: {
        name: "Burkoló Béla",
        companyName: "",
        taxNumber: "12345678-1-12",
        address: "Győr",
        phone: "+36 20 333 4444",
        email: "bela@example.com",
        logoDataUrl: null,
      },
    });
    expect(buf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(buf.length).toBeGreaterThan(5000);
  }, 30000);
});
