// One definition of the headline centre counts, shared by /admin and
// /regulator/reports so the two pages always agree.
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { TERMINAL_STATUSES } from "@/lib/statuses";

/**
 * Open applications: not a draft, not in a terminal status, and not
 * PROVISIONAL. A provisional centre already holds a licence, so it is counted
 * as licensed only, never in both.
 */
export const OPEN_APPLICATION_WHERE: Prisma.ApplicationWhereInput = {
  status: { notIn: ["DRAFT", "PROVISIONAL", ...TERMINAL_STATUSES] },
};

export const OPEN_APPLICATION_STATUS_EXCLUDED: string[] = ["DRAFT", "PROVISIONAL", ...TERMINAL_STATUSES];

/** Licensed centres: centres holding an ACTIVE licence, full or provisional, each counted once. */
export function countLicensedCentres(facilityScope: Prisma.FacilityWhereInput = {}) {
  return prisma.facility.count({ where: { ...facilityScope, licenses: { some: { status: "ACTIVE" } } } });
}

export function countOpenApplications(applicationScope: Prisma.ApplicationWhereInput = {}) {
  return prisma.application.count({ where: { ...applicationScope, ...OPEN_APPLICATION_WHERE } });
}
