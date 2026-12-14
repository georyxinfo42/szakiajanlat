// Kept apart from quote-pdf.tsx so server code can use it without loading react-pdf
// (which must never be imported on the server: it cannot run in the Cloudflare Worker).

/** "2026/0001" -> "arajanlat-2026-0001.pdf" */
export function pdfFileName(number: string): string {
  return `arajanlat-${number.replace(/[^\d]+/g, "-")}.pdf`;
}
