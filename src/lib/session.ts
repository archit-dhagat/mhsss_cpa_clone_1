import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

const SECRET = new TextEncoder().encode(
  process.env.SESSION_SECRET || "dev-only-fallback-secret-do-not-use-in-prod"
);
const COOKIE = "aegis_session";
const TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export type Role = "APPLICANT" | "REGULATOR" | "ADMIN" | "INSPECTOR" | "PARENT";

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: Role;
}

export async function createSession(payload: SessionPayload): Promise<void> {
  const token = await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${TTL_SECONDS}s`)
    .sign(SECRET);

  cookies().set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: TTL_SECONDS,
  });
}

export async function getSession(): Promise<SessionPayload | null> {
  const c = cookies().get(COOKIE);
  if (!c) return null;
  try {
    const { payload } = await jwtVerify(c.value, SECRET);
    return {
      userId: String(payload.userId),
      email: String(payload.email),
      name: String(payload.name),
      role: payload.role as Role,
    };
  } catch {
    return null;
  }
}

export async function destroySession(): Promise<void> {
  cookies().delete(COOKIE);
}

export async function requireSession(): Promise<SessionPayload> {
  const s = await getSession();
  if (!s) throw new Error("UNAUTHENTICATED");
  return s;
}

export async function requireRole(role: Role | Role[]): Promise<SessionPayload> {
  const s = await requireSession();
  const allowed = Array.isArray(role) ? role : [role];
  if (!allowed.includes(s.role)) throw new Error("FORBIDDEN");
  return s;
}
