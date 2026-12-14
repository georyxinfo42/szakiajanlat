import { logoKeyFromParams } from "@/lib/logo";
import { getStorage } from "@/lib/storage-runtime";

// Public: logos are shown on the customer's quote page. The file name is random and changes on
// every upload, so the response can be cached for good.
export async function GET(
  _req: Request,
  ctx: RouteContext<"/logo/[userId]/[file]">,
) {
  const { userId, file } = await ctx.params;
  const key = logoKeyFromParams(userId, file);
  if (!key) return new Response("Nem található.", { status: 404 });
  const stored = await getStorage()?.get(key);
  if (!stored) return new Response("Nem található.", { status: 404 });
  return new Response(stored.bytes as BodyInit, {
    headers: {
      "Content-Type": stored.contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
      // never interpreted as anything but an image
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
