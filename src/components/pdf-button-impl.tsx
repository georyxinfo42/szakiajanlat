"use client";

// Makes the quote PDF in the browser. Loaded only through pdf-button.tsx (next/dynamic, ssr: false),
// so neither this module nor react-pdf is part of the server bundle. react-pdf cannot run in the
// Cloudflare Worker (it needs a file system, runtime wasm compilation and React's client internals),
// and rendering here also keeps the server's CPU time low. react-pdf (~0.5 MB) is loaded only when the button is pressed.
import { useState } from "react";
import { Spinner } from "./ui";
import type { PdfQuote } from "@/lib/pdf/quote-pdf";

type Mode = "download" | "open";

async function makePdf(quote: PdfQuote): Promise<Blob> {
  const [{ pdf }, { QuotePdf, registerPdfFonts, PDF_FONT_FILES }] =
    await Promise.all([
      import("@react-pdf/renderer"),
      import("@/lib/pdf/quote-pdf"),
    ]);
  const origin = window.location.origin;
  registerPdfFonts({
    regular: `${origin}/fonts/${PDF_FONT_FILES.regular}`,
    bold: `${origin}/fonts/${PDF_FONT_FILES.bold}`,
  });
  const logoUrl = quote.seller.logoUrl?.startsWith("/")
    ? origin + quote.seller.logoUrl
    : quote.seller.logoUrl;
  try {
    return await pdf(
      <QuotePdf q={{ ...quote, seller: { ...quote.seller, logoUrl } }} />,
    ).toBlob();
  } catch (e) {
    if (!logoUrl) throw e;
    // the logo could not be loaded (deleted, storage switched off): the company name stands in for it
    return pdf(
      <QuotePdf q={{ ...quote, seller: { ...quote.seller, logoUrl: null } }} />,
    ).toBlob();
  }
}

function download(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export default function PdfButtonImpl({
  quote,
  fileName,
  mode = "download",
  className = "btn-secondary",
  children,
}: {
  quote: PdfQuote;
  fileName: string;
  mode?: Mode;
  className?: string;
  children: React.ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function onClick() {
    setBusy(true);
    setFailed(false);
    // open the tab now, while the click still counts as a user action (popup blockers)
    const tab = mode === "open" ? window.open("", "_blank") : null;
    try {
      const blob = await makePdf(quote);
      if (tab) tab.location.href = URL.createObjectURL(blob);
      else download(blob, fileName);
    } catch (e) {
      console.error("PDF generation failed", e);
      tab?.close();
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="contents">
      <button
        type="button"
        className={className}
        onClick={onClick}
        disabled={busy}
        aria-busy={busy}
      >
        {busy ? (
          <>
            <Spinner /> PDF készül…
          </>
        ) : (
          children
        )}
      </button>
      {failed && (
        <p className="field-error col-span-full" role="alert">
          Nem sikerült a PDF elkészítése. Próbáld újra.
        </p>
      )}
    </div>
  );
}
