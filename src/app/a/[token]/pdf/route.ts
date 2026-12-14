import { getPublicQuote } from "@/lib/public-quote";
import { toPdfQuote } from "@/lib/quotes";
import { logoDataUrl } from "@/lib/logo";
import { getStorage } from "@/lib/storage-runtime";
import { pdfFileName, renderQuotePdf } from "@/lib/pdf/quote-pdf";

export async function GET(_req: Request, ctx: RouteContext<"/a/[token]/pdf">) {
  const { token } = await ctx.params;
  const q = await getPublicQuote(token);
  if (!q) return new Response("Az ajánlat nem található.", { status: 404 });
  const logo = await logoDataUrl(getStorage(), q.user.logoKey);
  const pdf = await renderQuotePdf(toPdfQuote(q, q.user, logo));
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${pdfFileName(q.number)}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
      "Referrer-Policy": "no-referrer",
    },
  });
}
