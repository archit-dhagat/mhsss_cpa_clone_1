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
