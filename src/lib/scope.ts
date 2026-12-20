import type { Prisma } from "@prisma/client";
import type { SessionPayload } from "./session";

// Region scoping for server queries.
//   ADMIN                 → everything
//   REGULATOR / INSPECTOR → only records in the regions they cover
//                           (no covered regions → nothing)
//   APPLICANT (provider)  → only their own applications / facilities
//   PARENT                → no licensing records
// Use these fragments in every server query that lists or loads licensing
// records, and canAccessRegion() before acting on a single record.

const NOTHING = "__no_access__";

type ScopeSession = Pick<SessionPayload, "role" | "userId" | "regionIds">;

export function canAccessRegion(s: ScopeSession, regionId: string | null | undefined): boolean {
  if (s.role === "ADMIN") return true;
  if (s.role === "REGULATOR" || s.role === "INSPECTOR") {
    return !!regionId && s.regionIds.includes(regionId);
  }
  return false;
}

export function applicationScope(s: ScopeSession): Prisma.ApplicationWhereInput {
  switch (s.role) {
    case "ADMIN":
      return {};
    case "REGULATOR":
    case "INSPECTOR":
      return { regionId: { in: s.regionIds } };
    case "APPLICANT":
      return { applicantId: s.userId };
    default:
      return { id: NOTHING };
  }
}

export function facilityScope(s: ScopeSession): Prisma.FacilityWhereInput {
  switch (s.role) {
    case "ADMIN":
      return {};
    case "REGULATOR":
    case "INSPECTOR":
      return { regionId: { in: s.regionIds } };
    case "APPLICANT":
      return { ownerId: s.userId };
    default:
      return { id: NOTHING };
  }
}

export function licenceScope(s: ScopeSession): Prisma.LicenseWhereInput {
  return s.role === "ADMIN" ? {} : { facility: facilityScope(s) };
}

export function inspectionScope(s: ScopeSession): Prisma.InspectionWhereInput {
  return s.role === "ADMIN" ? {} : { application: applicationScope(s) };
}

export function adverseActionScope(s: ScopeSession): Prisma.AdverseActionWhereInput {
  return s.role === "ADMIN" ? {} : { facility: facilityScope(s) };
}

/**
 * Act on an inspection (record outcome, add/remove findings): must be in
 * region scope, and an INSPECTOR must also be the assigned inspector.
 */
export function canActOnInspection(
  s: ScopeSession,
  insp: { inspectorId: string | null; application: { regionId: string } }
): boolean {
  if (!canAccessRegion(s, insp.application.regionId)) return false;
  if (s.role === "INSPECTOR") return insp.inspectorId === s.userId;
  return true;
}

/** Centre staff (workforce training roster): scoped through the facility. */
export function staffScope(s: ScopeSession): Prisma.CentreStaffWhereInput {
  return s.role === "ADMIN" ? {} : { facility: facilityScope(s) };
}
