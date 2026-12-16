import { NextRequest, NextResponse } from "next/server";
import { destroySession } from "@/lib/session";

// PUBLIC route (allow-list exception): clearing a session needs no role.

// Build a redirect URL that respects the reverse proxy in front of us
// (Azure Container Apps, Cloudflare, etc.).  Without trusting
// x-forwarded-*, req.url reports the internal `http://localhost:3000`
// address and the browser ends up on a dead URL.
function destinationFor(req: NextRequest): URL {
  const requested = req.nextUrl.searchParams.get("to");
  const path = requested && requested.startsWith("/") ? requested : "/login";
  const proto =
    req.headers.get("x-forwarded-proto")?.split(",")[0].trim() ??
    req.nextUrl.protocol.replace(":", "") ??
    "https";
  const host =
    req.headers.get("x-forwarded-host")?.split(",")[0].trim() ??
    req.headers.get("host") ??
    req.nextUrl.host;
  return new URL(path, `${proto}://${host}`);
}

export async function POST(req: NextRequest) {
  await destroySession();
  return NextResponse.redirect(destinationFor(req));
}

export async function GET(req: NextRequest) {
  await destroySession();
  return NextResponse.redirect(destinationFor(req));
}
