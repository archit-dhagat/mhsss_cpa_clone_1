import { NextRequest, NextResponse } from "next/server";
import { destroySession } from "@/lib/session";
import { safeNext } from "@/lib/safe-next";
import { redirectLocation } from "@/lib/public-origin";
import { isCrossSiteRequest } from "@/lib/same-origin";

// PUBLIC route (allow-list exception): clearing a session needs no role.
//
// POST only. A GET sign-out could be triggered by any page (an <img> or a
// link), so GET answers 405. Cross-site POSTs are refused (Origin /
// Sec-Fetch-Site check) because SameSite does not stop a request that only
// clears the cookie.
//
// Redirect to a validated same-site path. The Location is relative (or on
// APP_URL when set), never built from Host / x-forwarded-host, so a spoofed
// header cannot turn sign-out into an open redirect. 303 so the POST is
// followed by a GET.
export async function POST(req: NextRequest) {
  if (
    isCrossSiteRequest({
      origin: req.headers.get("origin"),
      secFetchSite: req.headers.get("sec-fetch-site"),
      host: req.headers.get("host"),
      forwardedHost: req.headers.get("x-forwarded-host"),
    })
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  await destroySession();
  const path = safeNext(req.nextUrl.searchParams.get("to")) ?? "/login";
  const res = new NextResponse(null, {
    status: 303,
    headers: { Location: redirectLocation(path), "Cache-Control": "no-store" },
  });
  res.cookies.delete("aegis_session");
  return res;
}

export function GET() {
  return NextResponse.json({ error: "Method not allowed" }, { status: 405, headers: { Allow: "POST" } });
}
