// Server-only helpers for the admin Users API.
import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { STAFF_ROLES } from "@/lib/staff-users";

/**
 * Hash of a random secret that is thrown away at once: the account exists
 * but no password can sign in to it. A real bcrypt hash (not a sentinel) so
 * a sign-in attempt takes the same time as for any other account.
 */
export async function unusablePasswordHash(): Promise<string> {
  return hashPassword(crypto.randomBytes(32).toString("base64url"));
}

/** True when every id names a real Region row. */
export async function regionsExist(ids: string[]): Promise<boolean> {
  if (ids.length === 0) return true;
  const unique = Array.from(new Set(ids));
  const n = await prisma.region.count({ where: { id: { in: unique } } });
  return n === unique.length;
}

const STAFF_SELECT = {
  id: true,
  email: true,
  name: true,
  role: true,
  status: true,
  invitedAt: true,
  coverageRegions: { select: { id: true }, orderBy: { number: "asc" as const } },
} as const;

/** Loads a staff account (officer, inspector or administrator); null for anyone else. */
export async function findStaffUser(id: string) {
  const user = await prisma.user.findUnique({ where: { id }, select: STAFF_SELECT });
  if (!user || !(STAFF_ROLES as readonly string[]).includes(user.role)) return null;
  return user;
}

export type StaffUserRow = NonNullable<Awaited<ReturnType<typeof findStaffUser>>>;

/** Snapshot for audit before/after. Keys `email` and `name` are masked by scrubForAudit("User"). */
export function auditImage(u: StaffUserRow) {
  return {
    email: u.email,
    name: u.name,
    role: u.role,
    status: u.status,
    regionIds: u.coverageRegions.map((r) => r.id),
  };
}

/** Number of other active administrators, for the last-admin guard. */
export async function otherActiveAdmins(excludeId: string): Promise<number> {
  return prisma.user.count({ where: { role: "ADMIN", status: "ACTIVE", id: { not: excludeId } } });
}

export function jsonError(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}
