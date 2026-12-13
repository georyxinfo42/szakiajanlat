import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { safeAppPath } from "@/lib/safe-path";

/** Opening a notification marks it read, then follows its (internal) link. */
export async function GET(req: Request, ctx: RouteContext<"/app/ertesitesek/[id]">) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(new URL("/belepes", req.url));
  const { id } = await ctx.params;
  const n = await db.notification.findFirst({ where: { id, userId: user.id } });
  if (!n) return NextResponse.redirect(new URL("/app/ertesitesek", req.url));
  if (!n.readAt) await db.notification.update({ where: { id }, data: { readAt: new Date() } });
  const target = safeAppPath(n.link, "/app/ertesitesek");
  return NextResponse.redirect(new URL(target, req.url));
}
