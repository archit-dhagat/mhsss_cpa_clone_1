// Application status machine + display metadata.

/**
 * Humanize any enum-style status (UPPER_SNAKE_CASE) into a sentence-case
 * label.  Falls back gracefully for unknown values and explicit overrides
 * win.  Use this instead of ad-hoc `.replace(/_/g, " ")` to keep wording
 * consistent across portals.
 */
const STATUS_OVERRIDES: Record<string, string> = {
  // Application
  DOCS_REQUESTED: "Documents requested",
  PLAN_OF_CORRECTION: "Plan of correction",
  // CFS subsidy
  UNDER_REVIEW: "Under review",
  DENIED: "Denied",
  WITHDRAWN: "Withdrawn",
  // Background check
  APPLICATION_SUBMITTED: "Application submitted",
  DIRECTOR_APPROVAL_PENDING: "Director approval pending",
  LIVESCAN_SCHEDULED: "Livescan scheduled",
  BIOMETRICS_CAPTURED: "Biometrics captured",
  SEARCHES_IN_PROGRESS: "Searches in progress",
  DETERMINATION_NATIONAL: "National determination",
  DETERMINATION_COMPREHENSIVE: "Comprehensive determination",
  UNSATISFACTORY: "Unsatisfactory",
  APPEAL_FILED: "Appeal filed",
  EXPIRED: "Expired",
  // Inspection
  PASSED_WITH_DEFICIENCIES: "Passed with deficiencies",
  // Generic
  ACTIVE: "Active",
  CLOSED: "Closed",
  SUSPENDED: "Suspended",
  PENDING: "Pending",
  ACCEPTED: "Accepted",
  REJECTED: "Rejected",
  REVOKED: "Revoked",
  ISSUED: "Issued",
};

export function humanStatus(status: string | null | undefined): string {
  if (!status) return "—";
  if (STATUS_OVERRIDES[status]) return STATUS_OVERRIDES[status];
  return status
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/(^|\s)(\w)/g, (_, ws, c) => ws + c.toUpperCase());
}

export type AppStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "DOCS_REQUESTED"
  | "APPROVED"
  | "INSPECTION_SCHEDULED"
  | "INSPECTION_COMPLETE"
  | "PLAN_OF_CORRECTION"
  | "LICENSE_ISSUED"
  | "DENIED"
  | "WITHDRAWN";

export const APP_STATUS_LABEL: Record<AppStatus, string> = {
  DRAFT: "Draft",
  SUBMITTED: "Submitted",
  UNDER_REVIEW: "Under review",
  DOCS_REQUESTED: "Documents requested",
  APPROVED: "Approved",
  INSPECTION_SCHEDULED: "Inspection scheduled",
  INSPECTION_COMPLETE: "Inspection complete",
  PLAN_OF_CORRECTION: "Plan of correction",
  LICENSE_ISSUED: "License issued",
  DENIED: "Denied",
  WITHDRAWN: "Withdrawn",
};

export const APP_STATUS_TONE: Record<
  AppStatus,
  "neutral" | "info" | "warn" | "success" | "danger"
> = {
  DRAFT: "neutral",
  SUBMITTED: "info",
  UNDER_REVIEW: "info",
  DOCS_REQUESTED: "warn",
  APPROVED: "info",
  INSPECTION_SCHEDULED: "info",
  INSPECTION_COMPLETE: "info",
  PLAN_OF_CORRECTION: "warn",
  LICENSE_ISSUED: "success",
  DENIED: "danger",
  WITHDRAWN: "neutral",
};

// Allowed transitions (from -> to[]).  Permissive set so any reasonable
// path through the state machine is reachable from the UI.
export const ALLOWED_TRANSITIONS: Record<AppStatus, AppStatus[]> = {
  DRAFT: ["SUBMITTED", "WITHDRAWN"],
  SUBMITTED: ["UNDER_REVIEW", "WITHDRAWN"],
  UNDER_REVIEW: ["DOCS_REQUESTED", "APPROVED", "DENIED", "WITHDRAWN"],
  DOCS_REQUESTED: ["UNDER_REVIEW", "WITHDRAWN"],
  APPROVED: ["INSPECTION_SCHEDULED", "WITHDRAWN"],
  INSPECTION_SCHEDULED: ["INSPECTION_COMPLETE", "WITHDRAWN"],
  INSPECTION_COMPLETE: ["LICENSE_ISSUED", "PLAN_OF_CORRECTION", "DENIED"],
  PLAN_OF_CORRECTION: ["INSPECTION_COMPLETE", "DENIED"],
  LICENSE_ISSUED: [],
  DENIED: [],
  WITHDRAWN: [],
};

export function canTransition(from: AppStatus, to: AppStatus): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

export const APPLICANT_VISIBLE_STATUSES: AppStatus[] = [
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "DOCS_REQUESTED",
  "APPROVED",
  "INSPECTION_SCHEDULED",
  "INSPECTION_COMPLETE",
  "PLAN_OF_CORRECTION",
  "LICENSE_ISSUED",
  "DENIED",
  "WITHDRAWN",
];

// Linear progress visualization (skips terminal failures).
export const PROGRESS_STEPS: AppStatus[] = [
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "APPROVED",
  "INSPECTION_SCHEDULED",
  "INSPECTION_COMPLETE",
  "LICENSE_ISSUED",
];

export function progressIndex(status: AppStatus): number {
  // For "DOCS_REQUESTED" we treat it as paused at UNDER_REVIEW.
  if (status === "DOCS_REQUESTED") return PROGRESS_STEPS.indexOf("UNDER_REVIEW");
  if (status === "PLAN_OF_CORRECTION")
    return PROGRESS_STEPS.indexOf("INSPECTION_COMPLETE");
  if (status === "DENIED" || status === "WITHDRAWN") return -1;
  return PROGRESS_STEPS.indexOf(status);
}
