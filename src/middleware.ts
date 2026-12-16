import { NextResponse, type NextRequest } from "next/server";
import { configuredOrigin } from "@/lib/public-origin";

// Signed-out visitors to the adoption and foster care forms go to the
// parent sign-in with a return path. Only the cookie's presence is checked
// here; the pages still verify the session and role (FamilyGate).
const SESSION_COOKIE = "aegis_session";

export function middleware(req: NextRequest) {
  if (req.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  const q = new URLSearchParams({ role: "PARENT", next: req.nextUrl.pathname + req.nextUrl.search });
  // On APP_URL when set; otherwise on the request's own URL, which Next
  // sends as a relative Location. Never built from x-forwarded-host.
  const url = new URL(`/login?${q.toString()}`, configuredOrigin() ?? req.nextUrl.origin);
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/adoption/apply/:path*", "/adoption/track/:path*"] };
