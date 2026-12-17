import { NextResponse, type NextRequest } from "next/server";
import { configuredOrigin } from "@/lib/public-origin";

// Signed-out visitors to a signed-in area (or the adoption and foster care
// forms) go to sign-in with a return path. Only the cookie's presence is
// checked here; layouts and pages still verify the session and role. For
// signed-in requests the requested path is passed on as x-pathname, so a
// layout that finds the session expired can still send a return path.
const SESSION_COOKIE = "aegis_session";
const PATHNAME_HEADER = "x-pathname";

export function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname + req.nextUrl.search;
  if (req.cookies.has(SESSION_COOKIE)) {
    const headers = new Headers(req.headers);
    headers.set(PATHNAME_HEADER, path); // overwrites anything the client sent
    return NextResponse.next({ request: { headers } });
  }
  const family = req.nextUrl.pathname.startsWith("/adoption/") || req.nextUrl.pathname.startsWith("/parent");
  const q = new URLSearchParams(family ? { role: "PARENT", next: path } : { next: path });
  // On APP_URL when set; otherwise on the request's own URL, which Next
  // sends as a relative Location. Never built from x-forwarded-host.
  const url = new URL(`/login?${q.toString()}`, configuredOrigin() ?? req.nextUrl.origin);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    "/adoption/apply/:path*",
    "/adoption/track/:path*",
    "/admin/:path*",
    "/applicant/:path*",
    "/inspector/:path*",
    "/parent/:path*",
    "/regulator/:path*",
  ],
};
