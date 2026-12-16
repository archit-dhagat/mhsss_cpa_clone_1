// Day / night care referrals: option lists and labels. Pure constants.
// ILLUSTRATIVE: the reason categories and referral sources are placeholders
// drawn from the demo brief (Probation, School Welfare, Health); the CPA's
// own lists are to be confirmed.
import type { Tone } from "./adoption-statuses";

export type ReferralStatus = "OPEN" | "PLACED" | "CLOSED";

export const REFERRAL_STATUS_LABEL: Record<ReferralStatus, string> = {
  OPEN: "Open",
  PLACED: "Placed",
  CLOSED: "Closed",
};

export const REFERRAL_STATUS_TONE: Record<ReferralStatus, Tone> = {
  OPEN: "info",
  PLACED: "success",
  CLOSED: "neutral",
};

export function isReferralStatus(v: unknown): v is ReferralStatus {
  return v === "OPEN" || v === "PLACED" || v === "CLOSED";
}

/** Illustrative reason categories. */
export const REFERRAL_REASONS = [
  { value: "PARENT_WORKING_NIGHTS", label: "Parent works nights" },
  { value: "PARENT_WORKING_DAYS", label: "Parent works or studies" },
  { value: "FAMILY_SUPPORT", label: "Family support plan" },
  { value: "CHILD_DEVELOPMENT", label: "Child development needs" },
  { value: "SAFETY_PLAN", label: "Safety plan" },
  { value: "OTHER", label: "Other" },
] as const;

/** Illustrative referral sources. */
export const REFERRAL_SOURCES = [
  { value: "CPA", label: "CPA officer" },
  { value: "PROBATION", label: "Probation" },
  { value: "SCHOOL_WELFARE", label: "School Welfare" },
  { value: "HEALTH", label: "Health" },
  { value: "OTHER", label: "Other" },
] as const;

export const CARE_TYPES = [
  { value: "DAY_CARE", label: "Day care" },
  { value: "NIGHT_CARE", label: "Night care" },
] as const;

const label = (list: readonly { value: string; label: string }[]) =>
  Object.fromEntries(list.map((o) => [o.value, o.label])) as Record<string, string>;

export const REFERRAL_REASON_LABEL = label(REFERRAL_REASONS);
export const REFERRAL_SOURCE_LABEL = label(REFERRAL_SOURCES);
export const CARE_TYPE_LABEL = label(CARE_TYPES);

/** Licensed centre types that can take a referral of each care type. */
export function centreTypesFor(careType: string): string[] {
  return careType === "NIGHT_CARE" ? ["NIGHT_CARE"] : ["DAY_CARE", "HOME_BASED"];
}
