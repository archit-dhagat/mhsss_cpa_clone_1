// Server-only: imports Prisma. Public directory of licensed centres for
// /search. Returns only public-facing fields (no owner or internal ids
// beyond the facility id used for the detail link).
import type { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { isLicenceType, licenceTypeLabel, parseRegion, type LicenceType } from "./guyana";
import { OPEN_RESTRICTING_ENFORCEMENT_WHERE, enforcementStanding, type LicenceStanding } from "./licence-status";

export interface CentreSearchParams {
  /** Free text: centre name, village / town. */
  q?: string;
  /** Region id ("R4"), number ("4"), "Region 4" or region name. */
  region?: string;
  /** DAY_CARE | NIGHT_CARE | HOME_BASED */
  type?: string;
  centreOfExcellence?: boolean;
  take?: number;
}

export interface CentreSearchResult {
  id: string;
  name: string;
  licenceType: LicenceType | string;
  licenceTypeLabel: string;
  addressLine1: string;
  city: string;
  regionId: string;
  regionNumber: number | null;
  regionName: string | null;
  capacity: number;
  ages: string;
  phone: string | null;
  centreOfExcellence: boolean;
  acceptsSubsidy: boolean;
  licence: {
    number: string;
    provisional: boolean;
    issuedAt: Date;
    expiresAt: Date;
  } | null;
  /** Open compliance case that limits the licence (wording only; no case details are public). */
  standing: LicenceStanding | null;
}

/**
 * A licence the public may see: ACTIVE (never revoked) and not past its
 * expiry date. Licence validity is computed on read (see licence-status.ts),
 * so an expired provisional (or full) licence still stored as ACTIVE is
 * filtered out here.
 */
function publicLicenceWhere(now: Date = new Date()): Prisma.LicenseWhereInput {
  return { status: "ACTIVE", expiresAt: { gt: now } };
}

/** Licensed (active licence, active facility) centres, filterable by region and name. */
export async function searchLicensedCentres(params: CentreSearchParams = {}): Promise<CentreSearchResult[]> {
  const q = params.q?.trim();
  const region = params.region ? parseRegion(params.region) : undefined;
  if (params.region && !region) return []; // unknown region: no results, not all regions

  const live = publicLicenceWhere();
  const where: Prisma.FacilityWhereInput = {
    status: "ACTIVE",
    licenses: { some: live },
    ...(region ? { regionId: region.id } : {}),
    ...(params.type && isLicenceType(params.type) ? { licenseType: params.type } : {}),
    ...(params.centreOfExcellence ? { centreOfExcellence: true } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { city: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const rows = await prisma.facility.findMany({
    where,
    orderBy: [{ centreOfExcellence: "desc" }, { name: "asc" }],
    take: Math.min(Math.max(params.take ?? 100, 1), 500),
    include: {
      region: true,
      licenses: { where: live, orderBy: { issuedAt: "desc" }, take: 1 },
      adverseActions: { where: OPEN_RESTRICTING_ENFORCEMENT_WHERE, select: { actionType: true, status: true } },
    },
  });

  return rows.map((f) => {
    const l = f.licenses[0];
    return {
      id: f.id,
      name: f.name,
      licenceType: f.licenseType,
      licenceTypeLabel: licenceTypeLabel(f.licenseType),
      addressLine1: f.addressLine1,
      city: f.city,
      regionId: f.regionId,
      regionNumber: f.region?.number ?? null,
      regionName: f.region?.name ?? null,
      capacity: f.capacity,
      ages: f.ages,
      phone: f.phone,
      centreOfExcellence: f.centreOfExcellence,
      acceptsSubsidy: f.acceptsCaps,
      licence: l
        ? { number: l.licenseNumber, provisional: l.provisional, issuedAt: l.issuedAt, expiresAt: l.expiresAt }
        : null,
      standing: enforcementStanding(f.adverseActions),
    };
  });
}

/** Region list with licensed-centre counts, for the region filter. */
export async function regionsWithCentreCounts() {
  const [regions, counts] = await Promise.all([
    prisma.region.findMany({ orderBy: { number: "asc" } }),
    prisma.facility.groupBy({
      by: ["regionId"],
      where: { status: "ACTIVE", licenses: { some: publicLicenceWhere() } },
      _count: { _all: true },
    }),
  ]);
  const byId = new Map(counts.map((c) => [c.regionId, c._count._all]));
  return regions.map((r) => ({ id: r.id, number: r.number, name: r.name, centres: byId.get(r.id) ?? 0 }));
}

export interface CentreDetail extends CentreSearchResult {
  email: string | null;
  /** Most recent completed assessment: date and outcome only (inspector notes stay internal). */
  lastAssessment: { completedAt: Date; outcome: string | null } | null;
}

/** One licensed centre for the public detail page; null unless it has a current (unexpired, unrevoked) licence. */
export async function getLicensedCentre(id: string): Promise<CentreDetail | null> {
  const live = publicLicenceWhere();
  const f = await prisma.facility.findFirst({
    where: { id, status: "ACTIVE", licenses: { some: live } },
    include: {
      region: true,
      licenses: { where: live, orderBy: { issuedAt: "desc" }, take: 1 },
      adverseActions: { where: OPEN_RESTRICTING_ENFORCEMENT_WHERE, select: { actionType: true, status: true } },
      applications: {
        select: {
          inspections: {
            where: { completedAt: { not: null } },
            orderBy: { completedAt: "desc" },
            take: 1,
            select: { completedAt: true, outcome: true },
          },
        },
      },
    },
  });
  if (!f) return null;
  const l = f.licenses[0];
  const last = f.applications
    .flatMap((a) => a.inspections)
    .sort((a, b) => (b.completedAt?.getTime() ?? 0) - (a.completedAt?.getTime() ?? 0))[0];
  return {
    id: f.id,
    name: f.name,
    licenceType: f.licenseType,
    licenceTypeLabel: licenceTypeLabel(f.licenseType),
    addressLine1: f.addressLine1,
    city: f.city,
    regionId: f.regionId,
    regionNumber: f.region?.number ?? null,
    regionName: f.region?.name ?? null,
    capacity: f.capacity,
    ages: f.ages,
    phone: f.phone,
    email: f.email,
    centreOfExcellence: f.centreOfExcellence,
    acceptsSubsidy: f.acceptsCaps,
    licence: l
      ? { number: l.licenseNumber, provisional: l.provisional, issuedAt: l.issuedAt, expiresAt: l.expiresAt }
      : null,
    standing: enforcementStanding(f.adverseActions),
    lastAssessment: last?.completedAt ? { completedAt: last.completedAt, outcome: last.outcome } : null,
  };
}

/** Short labels for the public type filter and card badges. */
export const LICENCE_TYPE_SHORT: Record<LicenceType, string> = {
  DAY_CARE: "Day care",
  NIGHT_CARE: "Night care",
  HOME_BASED: "Home-based",
};
