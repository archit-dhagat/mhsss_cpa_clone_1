import { NextRequest, NextResponse } from "next/server";
import { destroySession } from "@/lib/session";
import { safeNext } from "@/lib/safe-next";
import { redirectLocation } from "@/lib/public-origin";

// PUBLIC route (allow-list exception): clearing a session needs no role.

// Redirect to a validated same-site path. The Location is relative (or on
// APP_URL when set), never built from Host / x-forwarded-host, so a spoofed
// header cannot turn sign-out into an open redirect. 303 so a POST is
// followed by a GET.
async function signOut(req: NextRequest) {
  await destroySession();
  const path = safeNext(req.nextUrl.searchParams.get("to")) ?? "/login";
  const res = new NextResponse(null, { status: 303, headers: { Location: redirectLocation(path) } });
  res.cookies.delete("aegis_session");
  return res;
}

export async function POST(req: NextRequest) {
  return signOut(req);
}

export async function GET(req: NextRequest) {
  return signOut(req);
}
