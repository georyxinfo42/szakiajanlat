"use client";

// Makes the quote PDF in the browser. Loaded only through pdf-button.tsx (next/dynamic, ssr: false),
// so neither this module nor react-pdf is part of the server bundle. react-pdf cannot run in the
// Cloudflare Worker (it needs a file system, runtime wasm compilation and React's client internals),
// and rendering here also keeps the server's CPU time low.
//
// How the finished file reaches the user matters as much as making it:
// - "download": an <a download> link with the real file name. Works everywhere (iOS 13+ asks first).
// - "open" (tradesperson's quote page): an in-memory PDF opened in a tab is not viewable on phones
//   (Android Chrome downloads it under a random name, iOS Safari pauses the page that is still
//   building it), and browsers only allow opening tabs / the share sheet right inside the click.
//   So the PDF is prepared in the background when the page opens (`prepare`), and the click then:
//   phones: share sheet (Viber, e-mail, Files…) with the proper file name, or a download if they
//   cannot share; desktop: opens it in a new tab;
//   anything refused or unsupported: falls back to downloading it.
import { useEffect, useState } from "react";
import { Spinner } from "./ui";
import type { PdfQuote } from "@/lib/pdf/quote-pdf";

type Mode = "download" | "open";

async function renderPdf(quote: PdfQuote): Promise<Blob> {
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
    // the logo could not be loaded: the company name stands in for it
    return pdf(
      <QuotePdf q={{ ...quote, seller: { ...quote.seller, logoUrl: null } }} />,
    ).toBlob();
  }
}

// One PDF per quote content, shared by the buttons on a page (they get equal but separate quote
// objects, so the key is the content); a failed attempt is forgotten so the next click retries.
const quoteKey = (quote: PdfQuote) => JSON.stringify(quote);
const cache = new Map<string, Promise<Blob>>();
function getPdf(quote: PdfQuote): Promise<Blob> {
  const key = quoteKey(quote);
  let p = cache.get(key);
  if (!p) {
    p = renderPdf(quote);
    p.catch(() => cache.delete(key));
    cache.set(key, p);
  }
  return p;
}

/** Ready blobs, so the click handler can act synchronously (inside the user gesture). */
const ready = new Map<string, Blob>();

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

function pdfFile(blob: Blob, fileName: string): File {
  return new File([blob], fileName, { type: "application/pdf" });
}

/** True on devices that can share files (phones, tablets, some desktops). */
function canShareFiles(): boolean {
  try {
    const probe = new File([new Uint8Array([37])], "a.pdf", {
      type: "application/pdf",
    });
    return (
      typeof navigator.share === "function" &&
      !!navigator.canShare?.({ files: [probe] })
    );
  } catch {
    return false;
  }
}

/** Phones and tablets: an in-memory PDF opened in a tab shows nothing there, so they never get one. */
function isMobile(): boolean {
  const uaData = (
    navigator as Navigator & { userAgentData?: { mobile?: boolean } }
  ).userAgentData;
  return (
    uaData?.mobile ??
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
  );
}

/** Share or open an already made PDF. Must run synchronously in the click handler. */
async function shareOrOpen(
  blob: Blob,
  fileName: string,
  share: boolean,
): Promise<void> {
  if (share) {
    try {
      await navigator.share({
        files: [pdfFile(blob, fileName)],
        title: fileName,
      });
      return;
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return; // the user closed the sheet
      // not allowed or failed: download instead
    }
  } else if (!isMobile()) {
    const url = URL.createObjectURL(blob);
    const tab = window.open(url, "_blank");
    if (tab) {
      setTimeout(() => URL.revokeObjectURL(url), 5 * 60_000);
      return;
    }
    URL.revokeObjectURL(url); // popup blocked: download instead
  }
  download(blob, fileName);
}

export default function PdfButtonImpl({
  quote,
  fileName,
  mode = "download",
  prepare = mode === "open",
  className = "btn-secondary",
  children,
}: {
  quote: PdfQuote;
  fileName: string;
  mode?: Mode;
  /** build the PDF in the background as soon as the button appears */
  prepare?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  // browser-only component (ssr: false), so the device can be asked right away
  const [share] = useState(() => mode === "open" && canShareFiles());

  useEffect(() => {
    if (!prepare) return;
    let alive = true;
    const t = setTimeout(() => {
      getPdf(quote).then(
        (b) => alive && ready.set(quoteKey(quote), b),
        () => {}, // shown on click, if it fails again
      );
    }, 300);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [quote, prepare]);

  async function onClick() {
    setFailed(false);
    const blob = ready.get(quoteKey(quote));
    if (blob) {
      // synchronous path: still inside the click, so tabs and the share sheet are allowed
      if (mode === "open") await shareOrOpen(blob, fileName, share);
      else download(blob, fileName);
      return;
    }
    setBusy(true);
    try {
      const made = await getPdf(quote);
      ready.set(quoteKey(quote), made);
      // the click's permission may have expired while waiting: shareOrOpen then falls back to a
      // download, which never needs it
      if (mode === "open") await shareOrOpen(made, fileName, share);
      else download(made, fileName);
    } catch (e) {
      console.error("PDF generation failed", e);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  const label = mode === "open" && share ? "PDF megosztása" : children;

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
          label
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
