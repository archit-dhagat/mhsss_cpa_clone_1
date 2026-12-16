// Server-only: imports Prisma. Subsidy scoping, live config and centre checks.
import type { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { getConfigNumber } from "./config";
import type { SessionPayload } from "./session";

type ScopeSession = Pick<SessionPayload, "role" | "userId" | "regionIds">;

const NOTHING = "__no_access__";

/**
 * Who sees which subsidy cases:
 *   PARENT    → only their own
 *   REGULATOR → cases whose chosen centre is in a region they cover
 *   ADMIN     → all
 *   others    → none
 */
export function subsidyScope(s: ScopeSession): Prisma.CapsApplicationWhereInput {
  switch (s.role) {
    case "ADMIN":
      return {};
    case "REGULATOR":
      return { chosenFacility: { regionId: { in: s.regionIds } } };
    case "PARENT":
      return { applicantId: s.userId };
    default:
      return { id: NOTHING };
  }
}

/** Officers may act on a case only when its centre's region is one they cover. */
export function canDecideCase(s: ScopeSession, centreRegionId: string | null | undefined): boolean {
  if (s.role === "ADMIN") return true;
  if (s.role === "REGULATOR") return !!centreRegionId && s.regionIds.includes(centreRegionId);
  return false;
}

/** Live amount and period from StateConfig (SUBSIDY domain), with the 2024-pilot defaults. */
export async function getSubsidyTerms(): Promise<{ perChild: number; months: number }> {
  const [perChild, months] = await Promise.all([
    getConfigNumber("SUBSIDY", "AMOUNT_PER_CHILD_GYD"),
    getConfigNumber("SUBSIDY", "PERIOD_MONTHS"),
  ]);
  return { perChild, months };
}

/** Licensed = active facility with a current (unrevoked, unexpired) licence: same rule as the public directory. */
export function licensedCentreWhere(now: Date = new Date()): Prisma.FacilityWhereInput {
  return { status: "ACTIVE", licenses: { some: { status: "ACTIVE", expiresAt: { gt: now } } } };
}

export async function findLicensedCentre(id: string) {
  return prisma.facility.findFirst({ where: { id, ...licensedCentreWhere() }, include: { region: true } });
}

/** Load one case within the session's scope, with everything the case pages show. */
export async function loadScopedCase(s: ScopeSession, id: string) {
  return prisma.capsApplication.findFirst({
    where: { AND: [{ id }, subsidyScope(s)] },
    include: {
      applicant: { select: { name: true, email: true, regionId: true } },
      children: { orderBy: { dateOfBirth: "asc" } },
      documents: { orderBy: [{ kind: "asc" }, { createdAt: "asc" }] },
      chosenFacility: {
        include: {
          region: true,
          licenses: { where: { status: "ACTIVE" }, orderBy: { issuedAt: "desc" }, take: 1 },
        },
      },
    },
  });
}

export type ScopedCase = NonNullable<Awaited<ReturnType<typeof loadScopedCase>>>;

/** Data for the printable award letter (approved or ended cases with an award). */
export async function awardLetterData(c: ScopedCase) {
  if (c.awardTotalGyd == null) return null;
  const officer = c.decidedById
    ? await prisma.user.findUnique({ where: { id: c.decidedById }, select: { name: true } })
    : null;
  const f = c.chosenFacility;
  return {
    caseNumber: c.caseNumber,
    decidedAt: c.decidedAt,
    parentName: c.applicant.name,
    children: c.children.map((ch) => ({ firstName: ch.firstName, lastName: ch.lastName, dateOfBirth: ch.dateOfBirth })),
    centre: f
      ? {
          name: f.name,
          addressLine1: f.addressLine1,
          city: f.city,
          regionId: f.regionId,
          licenceNumber: f.licenses[0]?.licenseNumber ?? null,
        }
      : null,
    perChild: c.awardPerChildGyd ?? 0,
    total: c.awardTotalGyd,
    periodStart: c.periodStart,
    periodEnd: c.periodEnd,
    decidedByName: officer?.name ?? null,
  };
}
