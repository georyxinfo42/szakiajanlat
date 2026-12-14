// Without file storage (beta Worker, no R2) quotes and PDFs must work and show the company name.
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { isValidElement } from "react";
import { renderToBuffer, Text } from "@react-pdf/renderer";

const storage = vi.hoisted(() => ({ value: null as object | null }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/storage-runtime", () => ({ getStorage: () => storage.value }));

import { shownLogoUrl } from "@/lib/logo-runtime";
import {
  PDF_FONT_FILES,
  QuotePdf,
  registerPdfFonts,
  type PdfQuote,
} from "@/lib/pdf/quote-pdf";

const KEY = "logos/cmabc123/AbCdEfGh12.png";

describe("no file storage", () => {
  it("hands out no logo URL, so nothing points at a missing file", () => {
    storage.value = null;
    expect(shownLogoUrl(KEY)).toBeNull();
    storage.value = {};
    expect(shownLogoUrl(KEY)).toBe("/logo/cmabc123/AbCdEfGh12.png");
    expect(shownLogoUrl(null)).toBeNull();
  });

  it("the PDF renders without a logo and shows the company name in its place", async () => {
    const dir = path.join(process.cwd(), "public", "fonts");
    registerPdfFonts({
      regular: path.join(dir, PDF_FONT_FILES.regular),
      bold: path.join(dir, PDF_FONT_FILES.bold),
    });
    const q: PdfQuote = {
      number: "2026/0001",
      title: "Teszt",
      createdAt: new Date(2026, 0, 5),
      validUntil: null,
      notes: "",
      discountPercent: 0,
      vatMode: "AFA27",
      vatRate: 27,
      odometerKm: null,
      items: [
        {
          name: "Munka",
          unit: "óra",
          quantity: 1,
          materialUnitPrice: 0,
          laborUnitPrice: 10000,
        },
      ],
      customer: { name: "Ügyfél", phone: "", email: "", address: "" },
      vehicle: null,
      seller: {
        name: "Kiss Péter",
        companyName: "Kiss Burkolás Kft.",
        taxNumber: "",
        address: "",
        phone: "",
        email: "",
        logoUrl: null,
      },
    };

    // the company name stands in the logo spot (header's first child) and in the seller block
    const texts: string[] = [];
    const walk = (n: unknown): void => {
      if (Array.isArray(n)) return n.forEach(walk);
      if (!isValidElement(n)) return;
      const props = n.props as { children?: unknown };
      if (n.type === Text && typeof props.children === "string")
        texts.push(props.children);
      walk(props.children);
    };
    walk(QuotePdf({ q }));
    expect(texts.filter((t) => t === "Kiss Burkolás Kft.").length).toBe(2);

    const buf = await renderToBuffer(<QuotePdf q={q} />);
    expect(buf.subarray(0, 5).toString()).toBe("%PDF-");
    expect(buf.toString("latin1")).not.toMatch(/\/Subtype\s*\/Image/); // no logo image
  }, 30000);
});
