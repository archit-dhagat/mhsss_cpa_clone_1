import { NextResponse, type NextRequest } from "next/server";

// Signed-out visitors to the adoption and foster care forms go to the
// parent sign-in with a return path. Only the cookie's presence is checked
// here; the pages still verify the session and role (FamilyGate).
const SESSION_COOKIE = "aegis_session";

export function middleware(req: NextRequest) {
  if (req.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  const url = req.nextUrl.clone();
  const next = req.nextUrl.pathname + req.nextUrl.search;
  url.pathname = "/login";
  url.search = "";
  url.searchParams.set("role", "PARENT");
  url.searchParams.set("next", next);
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/adoption/apply/:path*", "/adoption/track/:path*"] };
