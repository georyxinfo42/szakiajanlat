import { getCurrentUser } from "@/lib/auth";
import { getOwnQuote, toPdfQuote } from "@/lib/quotes";
import { pdfFileName, renderQuotePdf } from "@/lib/pdf/quote-pdf";

export async function GET(req: Request, ctx: RouteContext<"/app/ajanlatok/[id]/pdf">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Nincs bejelentkezve.", { status: 401 });
  const { id } = await ctx.params;
  const q = await getOwnQuote(user.id, id);
  if (!q) return new Response("Az ajánlat nem található.", { status: 404 });

  const pdf = await renderQuotePdf(toPdfQuote(q, user));
  const download = new URL(req.url).searchParams.has("letoltes");
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${pdfFileName(q.number)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
