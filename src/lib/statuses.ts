// Application status machine + display metadata.

/**
 * Humanize any enum-style status (UPPER_SNAKE_CASE) into a sentence-case
 * label.  Falls back gracefully for unknown values and explicit overrides
 * win.  Use this instead of ad-hoc `.replace(/_/g, " ")` to keep wording
 * consistent across portals.
 */
const STATUS_OVERRIDES: Record<string, string> = {
  // Application (Guyana CPA flow)
  DOCS_REQUESTED: "Documents requested",
  EXTERNAL_CHECKS: "External checks",
  REGISTERED: "Registered",
  ASSESSMENT_SCHEDULED: "Assessment scheduled",
  ASSESSMENT_COMPLETE: "Assessment complete",
  COMPLIANCE_NOTICE: "Compliance notice",
  LICENSED: "Licensed",
  PROVISIONAL: "Provisional",
  REFUSED: "Refused",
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
  | "EXTERNAL_CHECKS"
  | "REGISTERED"
  | "ASSESSMENT_SCHEDULED"
  | "ASSESSMENT_COMPLETE"
  | "COMPLIANCE_NOTICE"
  | "LICENSED"
  | "PROVISIONAL"
  | "REFUSED"
  | "REVOKED"
  | "WITHDRAWN";

export const APP_STATUSES: AppStatus[] = [
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "DOCS_REQUESTED",
  "EXTERNAL_CHECKS",
  "REGISTERED",
  "ASSESSMENT_SCHEDULED",
  "ASSESSMENT_COMPLETE",
  "COMPLIANCE_NOTICE",
  "LICENSED",
  "PROVISIONAL",
  "REFUSED",
  "REVOKED",
  "WITHDRAWN",
];

export function isAppStatus(v: unknown): v is AppStatus {
  return typeof v === "string" && (APP_STATUSES as string[]).includes(v);
}

export const APP_STATUS_LABEL: Record<AppStatus, string> = {
  DRAFT: "Draft",
  SUBMITTED: "Submitted",
  UNDER_REVIEW: "Under review",
  DOCS_REQUESTED: "Documents requested",
  EXTERNAL_CHECKS: "External checks",
  REGISTERED: "Registered",
  ASSESSMENT_SCHEDULED: "Assessment scheduled",
  ASSESSMENT_COMPLETE: "Assessment complete",
  COMPLIANCE_NOTICE: "Compliance notice",
  LICENSED: "Licensed",
  PROVISIONAL: "Provisional",
  REFUSED: "Refused",
  REVOKED: "Revoked",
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
  EXTERNAL_CHECKS: "info",
  REGISTERED: "info",
  ASSESSMENT_SCHEDULED: "info",
  ASSESSMENT_COMPLETE: "info",
  COMPLIANCE_NOTICE: "warn",
  LICENSED: "success",
  PROVISIONAL: "warn",
  REFUSED: "danger",
  REVOKED: "danger",
  WITHDRAWN: "neutral",
};

/**
 * Guyana licensing flow (Childcare and Development Services Act 2011,
 * Regulations 2016):
 *
 *   DRAFT → SUBMITTED → UNDER_REVIEW ⇄ DOCS_REQUESTED
 *         → EXTERNAL_CHECKS (Fire Service + public health)
 *         → REGISTERED
 *         → ASSESSMENT_SCHEDULED (Performance Monitoring Assessment, Reg. 19)
 *         → ASSESSMENT_COMPLETE  (passed)           → LICENSED (12 months)
 *         → COMPLIANCE_NOTICE    (deficiencies)     → re-assess | PROVISIONAL (≤3 months)
 *         → REFUSED              (failed)
 *   PROVISIONAL → re-assessment → LICENSED;  LICENSED / PROVISIONAL → REVOKED
 */
export const ALLOWED_TRANSITIONS: Record<AppStatus, AppStatus[]> = {
  DRAFT: ["SUBMITTED", "WITHDRAWN"],
  SUBMITTED: ["UNDER_REVIEW", "WITHDRAWN"],
  UNDER_REVIEW: ["DOCS_REQUESTED", "EXTERNAL_CHECKS", "REFUSED", "WITHDRAWN"],
  DOCS_REQUESTED: ["SUBMITTED", "UNDER_REVIEW", "WITHDRAWN"],
  EXTERNAL_CHECKS: ["REGISTERED", "DOCS_REQUESTED", "REFUSED", "WITHDRAWN"],
  REGISTERED: ["ASSESSMENT_SCHEDULED", "WITHDRAWN"],
  ASSESSMENT_SCHEDULED: ["ASSESSMENT_COMPLETE", "COMPLIANCE_NOTICE", "REFUSED", "WITHDRAWN"],
  ASSESSMENT_COMPLETE: ["LICENSED", "PROVISIONAL", "COMPLIANCE_NOTICE", "REFUSED"],
  COMPLIANCE_NOTICE: ["ASSESSMENT_SCHEDULED", "ASSESSMENT_COMPLETE", "PROVISIONAL", "REFUSED"],
  PROVISIONAL: ["ASSESSMENT_SCHEDULED", "REVOKED", "REFUSED"],
  LICENSED: ["REVOKED"],
  REFUSED: [],
  REVOKED: [],
  WITHDRAWN: [],
};

export function canTransition(from: AppStatus, to: AppStatus): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

/**
 * Transitions that only a dedicated endpoint may perform, because they
 * create or depend on other records:
 *   SUBMITTED            → /submit (provider)
 *   ASSESSMENT_SCHEDULED → /inspect (creates the Inspection)
 *   LICENSED/PROVISIONAL → /issue (creates the License + number)
 *   leaving ASSESSMENT_SCHEDULED for ASSESSMENT_COMPLETE / COMPLIANCE_NOTICE
 *                        → /api/inspections/[id] (records the outcome)
 */
export function isEndpointOnlyTransition(from: AppStatus, to: AppStatus): boolean {
  if (to === "SUBMITTED" || to === "ASSESSMENT_SCHEDULED") return true;
  if (to === "LICENSED" || to === "PROVISIONAL") return true;
  if (from === "ASSESSMENT_SCHEDULED" && (to === "ASSESSMENT_COMPLETE" || to === "COMPLIANCE_NOTICE")) {
    return true;
  }
  return false;
}

/** Statuses that end an application (no further work). */
export const TERMINAL_STATUSES: AppStatus[] = ["LICENSED", "REFUSED", "REVOKED", "WITHDRAWN"];

/** Statuses at which a licence record exists. */
export const LICENSED_STATUSES: AppStatus[] = ["LICENSED", "PROVISIONAL"];

export const APPLICANT_VISIBLE_STATUSES: AppStatus[] = [...APP_STATUSES];

// Linear progress visualization (skips side branches and terminal failures).
export const PROGRESS_STEPS: AppStatus[] = [
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "EXTERNAL_CHECKS",
  "REGISTERED",
  "ASSESSMENT_SCHEDULED",
  "ASSESSMENT_COMPLETE",
  "LICENSED",
];

export function progressIndex(status: AppStatus): number {
  if (status === "DOCS_REQUESTED") return PROGRESS_STEPS.indexOf("UNDER_REVIEW");
  if (status === "COMPLIANCE_NOTICE") return PROGRESS_STEPS.indexOf("ASSESSMENT_COMPLETE");
  // Provisional sits on the final step; ProgressTrack shows it as in progress, not complete.
  if (status === "PROVISIONAL") return PROGRESS_STEPS.indexOf("LICENSED");
  if (status === "REFUSED" || status === "REVOKED" || status === "WITHDRAWN") return -1;
  return PROGRESS_STEPS.indexOf(status);
}
