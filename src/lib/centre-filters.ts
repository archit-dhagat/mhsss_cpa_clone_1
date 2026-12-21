// Filters for the officer Centres page (one row per centre, with its current
// licence). Pure: no database access, safe in tests and client components.
// "Licensed" matches countLicensedCentres in centre-counts.ts: a centre holding
// an ACTIVE licence, full or provisional.

const DAY = 24 * 60 * 60 * 1000;

/** An ACTIVE licence expiring within this many days shows under "Expiring". */
export const EXPIRING_WITHIN_DAYS = 90;

export const CENTRE_FILTERS = ["all", "licensed", "provisional", "expiring", "unpaid", "suspended", "none"] as const;
export type CentreFilter = (typeof CENTRE_FILTERS)[number];

export const CENTRE_FILTER_LABEL: Record<CentreFilter, string> = {
  all: "All",
  licensed: "Licensed",
  provisional: "Provisional",
  expiring: "Expiring",
  unpaid: "Fee unpaid",
  suspended: "Suspended or closed",
  none: "No licence",
};

export interface CentreLicenceLike {
  status: string;
  provisional: boolean;
  expiresAt: Date | string;
  feePaidAt: Date | string | null;
}

export interface CentreLike {
  /** Facility status: PENDING | ACTIVE | CLOSED | SUSPENDED */
  status: string;
  /** The centre's current licence (see currentLicence), or null if it has none. */
  licence: CentreLicenceLike | null;
}

/**
 * The licence a centre row shows: the newest ACTIVE licence if there is one,
 * otherwise the newest licence of any status. Expects newest first.
 */
export function currentLicence<T extends { status: string }>(licencesNewestFirst: T[]): T | null {
  return licencesNewestFirst.find((l) => l.status === "ACTIVE") ?? licencesNewestFirst[0] ?? null;
}

export function parseCentreFilter(param: string | string[] | undefined | null): CentreFilter {
  const v = Array.isArray(param) ? param[0] : param;
  return (CENTRE_FILTERS as readonly string[]).includes(v ?? "") ? (v as CentreFilter) : "all";
}

export function matchesCentreFilter(centre: CentreLike, filter: CentreFilter, now: Date = new Date()): boolean {
  const l = centre.licence;
  switch (filter) {
    case "all":
      return true;
    case "licensed":
      return l?.status === "ACTIVE";
    case "provisional":
      return l?.status === "ACTIVE" && l.provisional;
    case "expiring":
      return l?.status === "ACTIVE" && new Date(l.expiresAt).getTime() - now.getTime() <= EXPIRING_WITHIN_DAYS * DAY;
    case "unpaid":
      return !!l && l.status !== "REVOKED" && !l.feePaidAt;
    case "suspended":
      return centre.status === "SUSPENDED" || centre.status === "CLOSED";
    case "none":
      return !l;
  }
}

export function countCentresByFilter(centres: CentreLike[], now: Date = new Date()): Record<CentreFilter, number> {
  const counts = Object.fromEntries(CENTRE_FILTERS.map((f) => [f, 0])) as Record<CentreFilter, number>;
  for (const c of centres) for (const f of CENTRE_FILTERS) if (matchesCentreFilter(c, f, now)) counts[f]++;
  return counts;
}
