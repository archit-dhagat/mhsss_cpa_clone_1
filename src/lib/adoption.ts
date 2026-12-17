// Server-only helpers for adoption / foster cases, referrals and
// protection cases: access scoping and reference numbers.
import type { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "./db";
import { requireRole } from "./session";
import type { Role, SessionPayload } from "./session";
import { clearanceFlags, normaliseEmail, type ClearanceFlag } from "./adoption-clearance";

type ScopeSession = Pick<SessionPayload, "role" | "userId" | "regionIds">;

/** Staff who may open adoption, referral and protection records. */
export const CASE_STAFF_ROLES: readonly Role[] = ["REGULATOR", "ADMIN"];
/** Public users who may apply to adopt or foster. */
export const ADOPTION_APPLICANT_ROLES: readonly Role[] = ["PARENT"];

const NOTHING = "__no_access__";

/** Staff list scope: ADMIN all, REGULATOR their covered regions, others nothing. */
export function staffRegionWhere(s: ScopeSession): { regionId?: { in: string[] } | string } {
  if (s.role === "ADMIN") return {};
  if (s.role === "REGULATOR") return { regionId: { in: s.regionIds } };
  return { regionId: NOTHING };
}

export function adoptionScope(s: ScopeSession): Prisma.AdoptionApplicationWhereInput {
  if (s.role === "PARENT") return { applicantUserId: s.userId };
  return staffRegionWhere(s);
}

export function canStaffAccessRegion(s: ScopeSession, regionId: string | null | undefined): boolean {
  if (s.role === "ADMIN") return true;
  if (s.role === "REGULATOR") return !!regionId && s.regionIds.includes(regionId);
  return false;
}

/**
 * Next reference number for a prefix, e.g. ("AD", 2026) → "CPA-AD-2026-0001".
 * Must be called inside the transaction that creates the record.
 */
export async function nextReference(tx: Prisma.TransactionClient, code: "AD" | "FC" | "RF" | "CP", year = new Date().getFullYear()) {
  const id = `${code}-${year}`;
  const row = await tx.adoptionSequence.upsert({
    where: { id },
    create: { id, lastValue: 1 },
    update: { lastValue: { increment: 1 } },
  });
  return `CPA-${code}-${year}-${String(row.lastValue).padStart(4, "0")}`;
}

/**
 * Guard + load for staff case endpoints: role allow-list first (401/403
 * before any DB lookup), then region scope (404 when out of region).
 */
export async function staffCaseGuard(id: string) {
  const g = await requireRole(CASE_STAFF_ROLES);
  if (!g.ok) return { ok: false as const, response: g.response };
  const app = await prisma.adoptionApplication.findUnique({
    where: { id },
    include: { homeStudies: { select: { id: true } } },
  });
  if (!app || !canStaffAccessRegion(g.session, app.regionId)) {
    return { ok: false as const, response: NextResponse.json({ error: "Not found" }, { status: 404 }) };
  }
  return { ok: true as const, session: g.session, app };
}

/**
 * Police clearance flags for a case: checks whose subject is the case account
 * holder, or whose account email matches an applicant email on the form.
 * See src/lib/adoption-clearance.ts for the linking rules.
 */
export async function caseClearanceFlags(applicationId: string, applicantUserId: string): Promise<ClearanceFlag[]> {
  const applicants = await prisma.adoptionApplicant.findMany({ where: { applicationId }, select: { email: true } });
  const emails = applicants.map((a) => normaliseEmail(a.email)).filter((x): x is string => !!x);
  const checks = await prisma.backgroundCheck.findMany({
    where: {
      OR: [
        { subjectId: applicantUserId },
        ...(emails.length ? [{ subject: { email: { in: emails, mode: "insensitive" as const } } }] : []),
      ],
    },
    select: { id: true, subjectId: true, status: true, appliedAt: true, subject: { select: { name: true, email: true } } },
  });
  return clearanceFlags(checks, applicantUserId, emails);
}
