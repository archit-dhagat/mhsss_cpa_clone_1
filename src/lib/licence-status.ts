// Licence validity computed on read (Phase 4): no cron job. A licence past
// its expiry date shows as expired everywhere, even though the stored
// status is still ACTIVE. Pure: safe in client components.
import { addMonths } from "date-fns";

export type LicenceState = "ACTIVE" | "PROVISIONAL" | "EXPIRING" | "EXPIRED" | "REVOKED";

const DAY = 24 * 60 * 60 * 1000;

/** Provisional licences show a warning in their last 30 days. */
export const PROVISIONAL_WARN_DAYS = 30;

export interface LicenceLike {
  status: string;
  provisional: boolean;
  expiresAt: Date | string;
}

/** Whole days until expiry (negative once past). */
export function daysUntil(d: Date | string, now: Date = new Date()): number {
  return Math.ceil((new Date(d).getTime() - now.getTime()) / DAY);
}

export function licenceState(l: LicenceLike, now: Date = new Date()): LicenceState {
  if (l.status === "REVOKED") return "REVOKED";
  if (l.status === "EXPIRED") return "EXPIRED";
  const days = daysUntil(l.expiresAt, now);
  if (days < 0) return "EXPIRED";
  if (l.provisional) return days <= PROVISIONAL_WARN_DAYS ? "EXPIRING" : "PROVISIONAL";
  return "ACTIVE";
}

export const LICENCE_STATE_LABEL: Record<LicenceState, string> = {
  ACTIVE: "Active",
  PROVISIONAL: "Provisional",
  EXPIRING: "Provisional",
  EXPIRED: "Expired",
  REVOKED: "Revoked",
};

export const LICENCE_STATE_TONE: Record<LicenceState, "success" | "warn" | "danger" | "neutral"> = {
  ACTIVE: "success",
  PROVISIONAL: "warn",
  EXPIRING: "warn",
  EXPIRED: "danger",
  REVOKED: "danger",
};

/** "Expires in 12 days" · "Expires today" · "Expired 3 days ago" */
export function expiryText(expiresAt: Date | string, now: Date = new Date()): string {
  const days = daysUntil(expiresAt, now);
  if (days < 0) {
    const n = -days;
    return `Expired ${n} day${n === 1 ? "" : "s"} ago`;
  }
  if (days === 0) return "Expires today";
  return `Expires in ${days} day${days === 1 ? "" : "s"}`;
}

/**
 * Expiry date of a licence issued at `issuedAt`: a full licence runs for
 * `validityMonths`, a provisional one for `provisionalMonths`. Month-end
 * safe: 30 Nov + 3 months is 28 (or 29) Feb, never early March.
 */
export function licenceExpiry(
  issuedAt: Date,
  kind: "FULL" | "PROVISIONAL",
  terms: { validityMonths: number; provisionalMonths: number }
): Date {
  return addMonths(issuedAt, kind === "FULL" ? terms.validityMonths : terms.provisionalMonths);
}

// ── Enforcement standing ────────────────────────────────────────────
// A licence can be valid on paper while an open compliance (enforcement)
// case restricts it. Public and officer screens derive their wording here
// so they agree with the Compliance case.

/** Compliance-case action types that limit a licence while the case is open. Most severe first. */
export const RESTRICTING_ACTION_TYPES = [
  "EMERGENCY_CLOSURE",
  "LONG_SUSPENSION",
  "SHORT_SUSPENSION",
  "RESTRICTED_LICENSE",
] as const;

/** Case statuses that end a case (the Compliance page counts these as resolved). */
export const ENDED_ENFORCEMENT_STATUSES = [
  "RESOLVED_UPHELD",
  "RESOLVED_OVERTURNED",
  "RESOLVED_SETTLED",
  "CLOSED",
] as const;

export interface EnforcementLike {
  actionType: string;
  status: string;
  resolvedAt?: Date | string | null;
}

export interface LicenceStanding {
  /** Wording for badges, e.g. "Licensed with restrictions". */
  label: string;
  tone: "warn" | "danger";
  actionType: (typeof RESTRICTING_ACTION_TYPES)[number];
  /** The provider has appealed; the restriction stands until the appeal is decided. */
  underAppeal: boolean;
}

const STANDING: Record<LicenceStanding["actionType"], { label: string; tone: LicenceStanding["tone"] }> = {
  EMERGENCY_CLOSURE: { label: "Emergency closure", tone: "danger" },
  LONG_SUSPENSION: { label: "Licence suspended", tone: "danger" },
  SHORT_SUSPENSION: { label: "Licence suspended", tone: "danger" },
  RESTRICTED_LICENSE: { label: "Licensed with restrictions", tone: "warn" },
};

/** Open case: not resolved and not in an ended status. */
export function isOpenEnforcement(a: EnforcementLike): boolean {
  return !a.resolvedAt && !(ENDED_ENFORCEMENT_STATUSES as readonly string[]).includes(a.status);
}

/**
 * The most severe open restricting compliance case, or null. Does not
 * override an expired or revoked licence: callers check licenceState first
 * (see licenceStandingFor).
 */
export function enforcementStanding(actions: EnforcementLike[]): LicenceStanding | null {
  const open = actions.filter(isOpenEnforcement);
  for (const type of RESTRICTING_ACTION_TYPES) {
    const hits = open.filter((a) => a.actionType === type);
    if (hits.length) {
      return { ...STANDING[type], actionType: type, underAppeal: hits.some((a) => a.status === "APPEAL_PENDING") };
    }
  }
  return null;
}

/** Standing for a licence: null when the licence is expired or revoked (those states already say more). */
export function licenceStandingFor(
  l: LicenceLike,
  actions: EnforcementLike[],
  now: Date = new Date()
): LicenceStanding | null {
  const st = licenceState(l, now);
  if (st === "EXPIRED" || st === "REVOKED") return null;
  return enforcementStanding(actions);
}

/** Prisma filter for open restricting cases (select actionType + status only). */
export const OPEN_RESTRICTING_ENFORCEMENT_WHERE = {
  actionType: { in: [...RESTRICTING_ACTION_TYPES] },
  status: { notIn: [...ENDED_ENFORCEMENT_STATUSES] },
  resolvedAt: null,
};
