import { NextResponse, type NextRequest } from "next/server";

// Optimistic check only: real authorization happens in requireUser() on every page/action.
export function proxy(req: NextRequest) {
  if (!req.cookies.has("sz_session")) {
    return NextResponse.redirect(new URL("/belepes", req.nextUrl));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/app/:path*"],
};
