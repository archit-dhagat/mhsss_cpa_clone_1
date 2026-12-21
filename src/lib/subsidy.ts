// Guyana working-parent childcare subsidy (Phase 5). Replaces Georgia CAPS.
// Pure constants and helpers (no Prisma), safe in client components.
// Server-only helpers (scope, live config, centre checks) are in
// src/lib/subsidy-server.ts.
//
// Known rule (2024 pilot, see CONFIG_DEFAULTS.SUBSIDY in src/lib/guyana.ts):
// G$50,000 per child for 3 months, for working parents, at a licensed centre
// the family chooses. Everything else in SUBSIDY_RULES is ILLUSTRATIVE.
import { addMonths, differenceInCalendarDays, differenceInYears } from "date-fns";
import { CONFIG_DEFAULTS } from "./guyana";

/** Working name: the official programme name is not confirmed. */
export const SUBSIDY_NAME = "Childcare subsidy";

export const SUBSIDY_AMOUNT_PER_CHILD_GYD = CONFIG_DEFAULTS.SUBSIDY.AMOUNT_PER_CHILD_GYD;
export const SUBSIDY_PERIOD_MONTHS = CONFIG_DEFAULTS.SUBSIDY.PERIOD_MONTHS;

// ILLUSTRATIVE: none of these are published. Change here once CPA confirms.
export const SUBSIDY_RULES = {
  /** ILLUSTRATIVE: most children on one application. */
  MAX_CHILDREN: 4,
  /** ILLUSTRATIVE: children must be under this age (licensed care covers 0 to 5 years). */
  CHILD_AGE_LIMIT_YEARS: 6,
  /** ILLUSTRATIVE: a family may apply again this many days before the period ends. */
  RENEWAL_WINDOW_DAYS: 14,
  /** ILLUSTRATIVE: no income test is published, so none is applied. */
  INCOME_TEST: null as null,
} as const;

// ─────────────── Statuses ───────────────

export type SubsidyStatus = "SUBMITTED" | "UNDER_REVIEW" | "APPROVED" | "DECLINED" | "ENDED";
export const SUBSIDY_STATUSES: SubsidyStatus[] = ["SUBMITTED", "UNDER_REVIEW", "APPROVED", "DECLINED", "ENDED"];

export const SUBSIDY_STATUS_LABEL: Record<SubsidyStatus, string> = {
  SUBMITTED: "Submitted",
  UNDER_REVIEW: "Under review",
  APPROVED: "Approved",
  DECLINED: "Declined",
  ENDED: "Ended",
};

export const SUBSIDY_STATUS_TONE: Record<SubsidyStatus, "info" | "warn" | "success" | "danger" | "neutral"> = {
  SUBMITTED: "info",
  UNDER_REVIEW: "warn",
  APPROVED: "success",
  DECLINED: "danger",
  ENDED: "neutral",
};

/** Officer actions and the move each one makes. */
export type SubsidyAction = "START_REVIEW" | "APPROVE" | "DECLINE" | "END";

export const SUBSIDY_ACTION_TARGET: Record<SubsidyAction, SubsidyStatus> = {
  START_REVIEW: "UNDER_REVIEW",
  APPROVE: "APPROVED",
  DECLINE: "DECLINED",
  END: "ENDED",
};

/** Allowed transitions. DECLINED and ENDED are final. */
export const SUBSIDY_TRANSITIONS: Record<SubsidyStatus, SubsidyStatus[]> = {
  SUBMITTED: ["UNDER_REVIEW", "APPROVED", "DECLINED"],
  UNDER_REVIEW: ["APPROVED", "DECLINED"],
  APPROVED: ["ENDED"],
  DECLINED: [],
  ENDED: [],
};

/** Map legacy Georgia CAPS values to the Phase 5 set. */
export function normaliseSubsidyStatus(s: string | null | undefined): SubsidyStatus {
  switch (s) {
    case "SUBMITTED":
    case "UNDER_REVIEW":
    case "APPROVED":
    case "DECLINED":
    case "ENDED":
      return s;
    case "DOCS_REQUESTED":
      return "UNDER_REVIEW";
    case "DENIED":
      return "DECLINED";
    case "CLOSED":
    case "WITHDRAWN":
      return "ENDED";
    default:
      return "SUBMITTED";
  }
}

export function canTransition(from: string, to: SubsidyStatus): boolean {
  return SUBSIDY_TRANSITIONS[normaliseSubsidyStatus(from)].includes(to);
}

/** Status as the family and officer should see it: an approved award past its end date has ended. */
export function effectiveStatus(c: { status: string; periodEnd?: Date | string | null }, now = new Date()): SubsidyStatus {
  const s = normaliseSubsidyStatus(c.status);
  if (s === "APPROVED" && c.periodEnd && new Date(c.periodEnd) < now) return "ENDED";
  return s;
}

/** Open = still waiting for a decision. */
export function isOpen(status: SubsidyStatus): boolean {
  return status === "SUBMITTED" || status === "UNDER_REVIEW";
}

/** An approved award that ends within the renewal window. */
export function isRenewalDue(c: { status: string; periodEnd?: Date | string | null }, now = new Date()): boolean {
  if (effectiveStatus(c, now) !== "APPROVED" || !c.periodEnd) return false;
  return differenceInCalendarDays(new Date(c.periodEnd), now) <= SUBSIDY_RULES.RENEWAL_WINDOW_DAYS;
}

/**
 * Whether the family may start a new application, given their cases.
 * Not while one is waiting for a decision, nor while an award runs outside
 * the renewal window.
 */
export function canApply(cases: { status: string; periodEnd?: Date | string | null }[], now = new Date()): boolean {
  return !cases.some((c) => {
    const s = effectiveStatus(c, now);
    if (isOpen(s)) return true;
    return s === "APPROVED" && !isRenewalDue(c, now);
  });
}

// ─────────────── Stages (for the tracker) ───────────────

export const SUBSIDY_STAGES = [
  { id: "SUBMITTED", label: "Submitted" },
  { id: "UNDER_REVIEW", label: "Under review" },
  { id: "APPROVED", label: "Approved" },
  { id: "ENDED", label: "Period ended" },
];

export function stageIndex(status: SubsidyStatus): number {
  switch (status) {
    case "SUBMITTED":
      return 0;
    case "UNDER_REVIEW":
      return 1;
    case "APPROVED":
      return 2;
    case "ENDED":
      return 3;
    default:
      return 1;
  }
}

// ─────────────── Award maths ───────────────

export interface Award {
  perChild: number;
  children: number;
  total: number;
  start: Date;
  end: Date;
}

/** G$ per child × children, for PERIOD_MONTHS from `start`. */
export function computeAward(
  children: number,
  start: Date,
  perChild: number = SUBSIDY_AMOUNT_PER_CHILD_GYD,
  months: number = SUBSIDY_PERIOD_MONTHS
): Award {
  return { perChild, children, total: perChild * children, start, end: addMonths(start, months) };
}

// ─────────────── Children ───────────────

export function ageInYears(dob: Date | string, at = new Date()): number {
  return differenceInYears(at, new Date(dob));
}

/** Legacy CapsChild.ageGroup, derived from the date of birth. */
export function ageGroupFor(dob: Date | string, at = new Date()): "INFANT" | "TODDLER" | "PRESCHOOL" | "SCHOOL_AGE" {
  const y = ageInYears(dob, at);
  if (y < 1) return "INFANT";
  if (y < 3) return "TODDLER";
  if (y < 6) return "PRESCHOOL";
  return "SCHOOL_AGE";
}

export function childAgeOk(dob: Date | string, at = new Date()): boolean {
  const d = new Date(dob);
  if (Number.isNaN(d.getTime()) || d > at) return false;
  return ageInYears(d, at) < SUBSIDY_RULES.CHILD_AGE_LIMIT_YEARS;
}

/** Why a child's date of birth is not eligible, or null if it is. */
export function childDobError(dob: Date | string, at = new Date()): string | null {
  if (!dob) return "Enter a date of birth";
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return "Enter a date of birth";
  if (d > at) return "Date of birth cannot be in the future";
  if (!childAgeOk(d, at)) return `Child must be under ${SUBSIDY_RULES.CHILD_AGE_LIMIT_YEARS}`;
  return null;
}

export function ageLabel(dob: Date | string, at = new Date()): string {
  const d = new Date(dob);
  const y = ageInYears(d, at);
  if (y >= 1) return `${y} year${y === 1 ? "" : "s"}`;
  const m = Math.max(0, Math.floor((at.getTime() - d.getTime()) / (30.44 * 86400000)));
  return `${m} month${m === 1 ? "" : "s"}`;
}

// ─────────────── Proof documents (ILLUSTRATIVE list) ───────────────

export type SubsidyDocKind = "PARENT_ID" | "PROOF_OF_WORK" | "BIRTH_CERTIFICATE";

/** What each document proves (shown as the field name). */
export const SUBSIDY_DOC_LABEL: Record<SubsidyDocKind, string> = {
  PARENT_ID: "Identity proof",
  PROOF_OF_WORK: "Employment proof",
  BIRTH_CERTIFICATE: "Proof of child's age",
};

/** The documents accepted for each (shown in the "i" tip as "Accepted: …"). */
export const SUBSIDY_DOC_ACCEPTED: Record<SubsidyDocKind, string> = {
  PARENT_ID: "ID card or passport",
  PROOF_OF_WORK: "Job letter or pay slip",
  BIRTH_CERTIFICATE: "The child's birth certificate",
};

export function isDocKind(v: unknown): v is SubsidyDocKind {
  return v === "PARENT_ID" || v === "PROOF_OF_WORK" || v === "BIRTH_CERTIFICATE";
}

// ─────────────── Eligibility checklist ───────────────

export interface ChecklistItem {
  id: string;
  label: string;
  ok: boolean;
}

export function eligibilityChecklist(c: {
  employerName?: string | null;
  jobTitle?: string | null;
  submittedAt?: Date | string | null;
  children: { id: string; dateOfBirth: Date | string }[];
  documents: { kind: string; childId: string | null }[];
  centreLicensed: boolean;
  otherActiveAward: boolean;
}): ChecklistItem[] {
  const at = c.submittedAt ? new Date(c.submittedAt) : new Date();
  const has = (k: SubsidyDocKind) => c.documents.some((d) => d.kind === k);
  const birthCerts = new Set(c.documents.filter((d) => d.kind === "BIRTH_CERTIFICATE").map((d) => d.childId));
  return [
    { id: "work", label: "Working parent: employer given", ok: !!c.employerName?.trim() && !!c.jobTitle?.trim() },
    { id: "proof", label: SUBSIDY_DOC_LABEL.PROOF_OF_WORK, ok: has("PROOF_OF_WORK") },
    { id: "id", label: SUBSIDY_DOC_LABEL.PARENT_ID, ok: has("PARENT_ID") },
    {
      id: "ages",
      label: `Each child under ${SUBSIDY_RULES.CHILD_AGE_LIMIT_YEARS}`,
      ok: c.children.length > 0 && c.children.every((ch) => childAgeOk(ch.dateOfBirth, at)),
    },
    {
      id: "births",
      label: "Proof of age for each child",
      ok: c.children.length > 0 && c.children.every((ch) => birthCerts.has(ch.id)),
    },
    {
      id: "count",
      label: `${SUBSIDY_RULES.MAX_CHILDREN} children or fewer`,
      ok: c.children.length > 0 && c.children.length <= SUBSIDY_RULES.MAX_CHILDREN,
    },
    { id: "centre", label: "Chosen centre holds an active licence", ok: c.centreLicensed },
    { id: "overlap", label: "No other award running", ok: !c.otherActiveAward },
  ];
}

/** CPA-SUB-2026-004213 */
export function newCaseNumber(now = new Date()): string {
  return `CPA-SUB-${now.getFullYear()}-${String(Math.floor(Math.random() * 1_000_000)).padStart(6, "0")}`;
}
