import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SignJWT, jwtVerify } from "jose";
import * as React from "react";
import { prisma } from "@/lib/db";

const COOKIE = "aegis_session";
const TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const DEV_FALLBACK_SECRET = "dev-only-fallback-secret-do-not-use-in-prod";
/** Placeholder values that must never sign production sessions (see .env.example). */
const PLACEHOLDER_SECRETS = ["change-me-to-a-long-random-string", DEV_FALLBACK_SECRET];

/**
 * Resolve the signing secret lazily (not at module load) so `next build`
 * can run without it. In production a missing or short secret is fatal;
 * the dev fallback exists only when NODE_ENV !== "production".
 */
let cachedSecret: Uint8Array | null = null;
function getSecret(): Uint8Array {
  if (cachedSecret) return cachedSecret;
  const fromEnv = process.env.SESSION_SECRET;
  if (!fromEnv || fromEnv.length < 32 || PLACEHOLDER_SECRETS.includes(fromEnv)) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "SESSION_SECRET is missing, shorter than 32 characters or still the example placeholder. Refusing to sign or verify sessions in production."
      );
    }
    if (!fromEnv) {
      console.warn("[session] SESSION_SECRET not set — using the development fallback secret.");
    }
  }
  cachedSecret = new TextEncoder().encode(fromEnv || DEV_FALLBACK_SECRET);
  return cachedSecret;
}

/**
 * Internal role codes (kept from the original build). Guyana meanings:
 *   APPLICANT = provider (caregiver or sponsor)
 *   REGULATOR = CPA licensing officer (Registration and Licensing Officer)
 *   INSPECTOR = inspector / monitoring officer
 *   PARENT    = parent / guardian
 *   ADMIN     = MHSSS administrator
 * Display labels live in src/lib/roles.ts.
 */
export type Role = "APPLICANT" | "REGULATOR" | "ADMIN" | "INSPECTOR" | "PARENT";
export const ROLES: readonly Role[] = ["APPLICANT", "REGULATOR", "ADMIN", "INSPECTOR", "PARENT"];

function isRole(v: unknown): v is Role {
  return typeof v === "string" && (ROLES as readonly string[]).includes(v);
}

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: Role;
  /** Home region of the user ("R4"), if any. */
  regionId: string | null;
  /** Regions a REGULATOR / INSPECTOR may act on. Empty for everyone else. */
  regionIds: string[];
}

export async function createSession(payload: SessionPayload): Promise<void> {
  const token = await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${TTL_SECONDS}s`)
    .sign(getSecret());

  cookies().set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: TTL_SECONDS,
  });
}

/**
 * The verified session, or null. Beyond the signature and expiry, the account
 * must still exist, be ACTIVE and hold the same role: a cookie from before a
 * database reset, or of a user an admin has since disabled or re-roled, is
 * treated as signed out. Cached per request, so the lookup runs once.
 */
// React's per-request cache exists only in the Next server build; elsewhere (unit tests) run uncached.
const perRequest: <F extends (...args: never[]) => unknown>(fn: F) => F =
  (React as unknown as { cache?: <F>(fn: F) => F }).cache ?? ((fn) => fn);

export const getSession = perRequest(async (): Promise<SessionPayload | null> => {
  const s = await verifiedCookie();
  if (!s) return null;
  try {
    const user = await prisma.user.findUnique({ where: { id: s.userId }, select: { role: true, status: true } });
    if (!user || user.status !== "ACTIVE" || user.role !== s.role) return null;
  } catch {
    return null;
  }
  return s;
});

async function verifiedCookie(): Promise<SessionPayload | null> {
  const c = cookies().get(COOKIE);
  if (!c) return null;
  const secret = getSecret(); // outside try: a missing prod secret must fail loudly
  try {
    const { payload } = await jwtVerify(c.value, secret, { algorithms: ["HS256"] });
    if (!isRole(payload.role) || typeof payload.userId !== "string") return null;
    const regionIds = Array.isArray(payload.regionIds)
      ? payload.regionIds.filter((r): r is string => typeof r === "string")
      : [];
    return {
      userId: payload.userId,
      email: String(payload.email),
      name: String(payload.name),
      role: payload.role,
      regionId: typeof payload.regionId === "string" ? payload.regionId : null,
      regionIds,
    };
  } catch {
    return null;
  }
}

export async function destroySession(): Promise<void> {
  cookies().delete(COOKIE);
}

export type Guard =
  | { ok: true; session: SessionPayload }
  | { ok: false; response: NextResponse };

/**
 * Route-handler guard: explicit allow-list of roles. Returns a 401/403
 * JSON response (never throws) so callers can bail out before parsing
 * the body or touching the database:
 *
 *   const g = await requireRole(["REGULATOR", "ADMIN"]);
 *   if (!g.ok) return g.response;
 */
export async function requireRole(allowed: readonly Role[]): Promise<Guard> {
  const s = await getSession();
  if (!s) {
    return { ok: false, response: NextResponse.json({ error: "Unauthenticated" }, { status: 401 }) };
  }
  if (!allowed.includes(s.role)) {
    return { ok: false, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { ok: true, session: s };
}

/** Any signed-in user (still an explicit check, for symmetry with requireRole). */
export async function requireSession(): Promise<Guard> {
  return requireRole(ROLES);
}
