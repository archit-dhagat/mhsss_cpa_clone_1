import { NextResponse, type NextRequest } from "next/server";

// Signed-out visitors to the adoption and foster care forms go to the
// parent sign-in with a return path. Only the cookie's presence is checked
// here; the pages still verify the session and role (FamilyGate).
const SESSION_COOKIE = "aegis_session";

// Behind a reverse proxy, req.nextUrl reports the internal address, so the
// public origin is rebuilt from x-forwarded-* (as the logout route does).
function publicOrigin(req: NextRequest): string {
  const proto = req.headers.get("x-forwarded-proto")?.split(",")[0].trim() || req.nextUrl.protocol.replace(":", "");
  const host = req.headers.get("x-forwarded-host")?.split(",")[0].trim() || req.headers.get("host") || req.nextUrl.host;
  return `${proto}://${host}`;
}

export function middleware(req: NextRequest) {
  if (req.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  const url = new URL("/login", publicOrigin(req));
  url.searchParams.set("role", "PARENT");
  url.searchParams.set("next", req.nextUrl.pathname + req.nextUrl.search);
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/adoption/apply/:path*", "/adoption/track/:path*"] };
