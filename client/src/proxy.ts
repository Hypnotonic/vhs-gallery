import { NextResponse, type NextRequest } from "next/server";
import { loginPath } from "@/utils/routes";

/**
 * Guests go to the login page before anything is loaded, and from there back
 * to the page they wanted. This only looks at whether there is a cookie; the
 * API checks the session itself.
 */
export function proxy(request: NextRequest) {
  if (request.cookies.has("vhs_session")) return NextResponse.next();
  const { pathname, searchParams } = request.nextUrl;
  // Next.js adds a parameter of its own to the requests between pages
  searchParams.delete("_rsc");
  const from = searchParams.size ? `${pathname}?${searchParams}` : pathname;
  return NextResponse.redirect(new URL(loginPath(from), request.url));
}

export const config = {
  matcher: [
    "/shelf/:path*",
    "/timeline/:path*",
    "/account/:path*",
    "/admin/:path*",
  ],
};
