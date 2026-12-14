import { describe, it, expect } from "vitest";
import path from "node:path";
import { renderToBuffer } from "@react-pdf/renderer";
import { pdfFileName } from "./file-name";
import { PDF_FONT_FILES, QuotePdf, pdfLogoSource, registerPdfFonts, type PdfQuote } from "./quote-pdf";

// Node rendering of the same document the browser renders (fonts from disk instead of URLs)
async function renderQuotePdf(q: PdfQuote) {
  const dir = path.join(process.cwd(), "public", "fonts");
  registerPdfFonts({ regular: path.join(dir, PDF_FONT_FILES.regular), bold: path.join(dir, PDF_FONT_FILES.bold) });
  return renderToBuffer(<QuotePdf q={q} />);
}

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
        logoUrl: null,
      },
    });
    expect(buf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(buf.length).toBeGreaterThan(5000);
  }, 30000);

  it("embeds only our own logo URLs and PNG/JPEG data URLs", () => {
    expect(pdfLogoSource("/logo/cmabc123/AbC_d-0123456789.png")).toBe("/logo/cmabc123/AbC_d-0123456789.png");
    expect(pdfLogoSource("https://szakiajanlat.hu/logo/cmabc123/AbC_d-0123456789.jpg")).not.toBeNull();
    expect(pdfLogoSource("data:image/png;base64,iVBORw0KGgo=")).not.toBeNull();
    expect(pdfLogoSource("https://evil.example/tracker.png")).toBeNull();
    expect(pdfLogoSource("data:image/svg+xml;base64,PHN2Zz4=")).toBeNull();
    expect(pdfLogoSource(null)).toBeNull();
  });
});
