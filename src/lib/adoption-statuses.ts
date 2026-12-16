// Adoption and foster care: statuses, transitions and form option lists.
// Pure constants (no Prisma) so client components can import them.
//
// DRAFT, PENDING CPA CONFIRMATION. The stage list below is pieced together
// from the CPA Form A / Form B and news reports (see
// docs/research/adoption-guyana.md). The official stage list, who acts at
// each stage, and the foster care process are still to be confirmed with
// the Childcare and Protection Agency. Change it here only.

export type AdoptionType = "ADOPTION" | "FOSTER";

export type AdoptionStatus =
  | "SUBMITTED"
  | "SCREENING"
  | "ASSESSMENT"
  | "BOARD_REVIEW"
  | "DEFERRED"
  | "APPROVED"
  | "REJECTED"
  | "COURT_PENDING"
  | "ORDER_GRANTED"
  | "CLOSED"
  // Foster only (illustrative): approved carer, ready for placements.
  | "APPROVED_CARER";

export const ADOPTION_STATUSES: AdoptionStatus[] = [
  "SUBMITTED",
  "SCREENING",
  "ASSESSMENT",
  "BOARD_REVIEW",
  "DEFERRED",
  "APPROVED",
  "REJECTED",
  "COURT_PENDING",
  "ORDER_GRANTED",
  "CLOSED",
  "APPROVED_CARER",
];

export function isAdoptionStatus(v: unknown): v is AdoptionStatus {
  return typeof v === "string" && (ADOPTION_STATUSES as string[]).includes(v);
}

export const ADOPTION_STATUS_LABEL: Record<AdoptionStatus, string> = {
  SUBMITTED: "Submitted",
  SCREENING: "Screening",
  ASSESSMENT: "Home study",
  BOARD_REVIEW: "Board review",
  DEFERRED: "Deferred",
  APPROVED: "Approved",
  REJECTED: "Not approved",
  COURT_PENDING: "At court",
  ORDER_GRANTED: "Order granted",
  CLOSED: "Closed",
  APPROVED_CARER: "Approved carer",
};

export type Tone = "neutral" | "info" | "warn" | "success" | "danger" | "brand" | "gold";

export const ADOPTION_STATUS_TONE: Record<AdoptionStatus, Tone> = {
  SUBMITTED: "info",
  SCREENING: "info",
  ASSESSMENT: "brand",
  BOARD_REVIEW: "warn",
  DEFERRED: "neutral",
  APPROVED: "success",
  REJECTED: "danger",
  COURT_PENDING: "brand",
  ORDER_GRANTED: "success",
  CLOSED: "neutral",
  APPROVED_CARER: "success",
};

export const TYPE_LABEL: Record<AdoptionType, string> = {
  ADOPTION: "Adoption",
  FOSTER: "Foster care",
};

/**
 * Allowed transitions (draft). Some transitions need a record and are only
 * possible through their own endpoint (see ENDPOINT_ONLY below).
 */
export const ADOPTION_TRANSITIONS: Record<AdoptionStatus, AdoptionStatus[]> = {
  SUBMITTED: ["SCREENING", "CLOSED"],
  SCREENING: ["ASSESSMENT", "REJECTED", "CLOSED"],
  ASSESSMENT: ["BOARD_REVIEW", "CLOSED"],
  BOARD_REVIEW: ["APPROVED", "DEFERRED", "REJECTED"],
  DEFERRED: ["ASSESSMENT", "BOARD_REVIEW", "CLOSED"],
  APPROVED: ["COURT_PENDING"],
  COURT_PENDING: ["ORDER_GRANTED", "CLOSED"],
  ORDER_GRANTED: ["CLOSED"],
  REJECTED: [],
  CLOSED: [],
  APPROVED_CARER: ["CLOSED"],
};

/** Shorter illustrative foster flow (no Board or court step assumed). */
export const FOSTER_TRANSITIONS: Record<AdoptionStatus, AdoptionStatus[]> = {
  SUBMITTED: ["SCREENING", "CLOSED"],
  SCREENING: ["ASSESSMENT", "REJECTED", "CLOSED"],
  ASSESSMENT: ["APPROVED", "REJECTED", "CLOSED"],
  APPROVED: ["APPROVED_CARER"],
  APPROVED_CARER: ["CLOSED"],
  REJECTED: [],
  CLOSED: [],
  BOARD_REVIEW: [],
  DEFERRED: [],
  COURT_PENDING: [],
  ORDER_GRANTED: [],
};

export function transitionsFor(type: string): Record<AdoptionStatus, AdoptionStatus[]> {
  return type === "FOSTER" ? FOSTER_TRANSITIONS : ADOPTION_TRANSITIONS;
}

export function canTransitionCase(type: string, from: string, to: string): boolean {
  if (!isAdoptionStatus(from) || !isAdoptionStatus(to)) return false;
  return transitionsFor(type)[from].includes(to);
}

/**
 * Transitions that must go through a record-creating endpoint:
 *   board decision → /board-decision, court order → /court-order.
 */
export function isEndpointOnly(type: string, from: AdoptionStatus, to: AdoptionStatus): boolean {
  if (type !== "FOSTER" && from === "BOARD_REVIEW") return true;
  if (to === "ORDER_GRANTED") return true;
  return false;
}

export const TERMINAL: AdoptionStatus[] = ["REJECTED", "CLOSED"];

/** Stages shown on the applicant's tracker and the case file. */
export const ADOPTION_STAGES: { id: AdoptionStatus; label: string }[] = [
  { id: "SUBMITTED", label: "Submitted" },
  { id: "SCREENING", label: "Screening" },
  { id: "ASSESSMENT", label: "Home study" },
  { id: "BOARD_REVIEW", label: "Board review" },
  { id: "COURT_PENDING", label: "Court" },
  { id: "ORDER_GRANTED", label: "Order granted" },
];

export const FOSTER_STAGES: { id: AdoptionStatus; label: string }[] = [
  { id: "SUBMITTED", label: "Submitted" },
  { id: "SCREENING", label: "Screening" },
  { id: "ASSESSMENT", label: "Home study" },
  { id: "APPROVED", label: "Approved" },
  { id: "APPROVED_CARER", label: "Approved carer" },
];

export function stagesFor(type: string) {
  return type === "FOSTER" ? FOSTER_STAGES : ADOPTION_STAGES;
}

/** Index of the current stage on the tracker. */
export function stageIndex(type: string, status: string): number {
  const stages = stagesFor(type);
  const map: Record<string, AdoptionStatus> =
    type === "FOSTER"
      ? {}
      : { DEFERRED: "BOARD_REVIEW", APPROVED: "COURT_PENDING", CLOSED: "ORDER_GRANTED" };
  const target = map[status] ?? status;
  const i = stages.findIndex((s) => s.id === target);
  return i < 0 ? 0 : i;
}

/** The one primary next action shown to staff for each status. */
export type NextAction =
  | { kind: "transition"; to: AdoptionStatus; label: string; confirm: string }
  | { kind: "homeStudy"; label: string }
  | { kind: "board"; label: string }
  | { kind: "court"; label: string }
  | { kind: "none"; label: string };

export function nextActionFor(type: string, status: string, hasHomeStudy: boolean): NextAction {
  const foster = type === "FOSTER";
  switch (status) {
    case "SUBMITTED":
      return { kind: "transition", to: "SCREENING", label: "Start screening", confirm: "Start screening this application?" };
    case "SCREENING":
      return { kind: "transition", to: "ASSESSMENT", label: "Move to home study", confirm: "Screening is complete. Move to home study?" };
    case "ASSESSMENT":
      if (!hasHomeStudy) return { kind: "homeStudy", label: "Record home study" };
      return foster
        ? { kind: "transition", to: "APPROVED", label: "Approve", confirm: "Approve this foster application?" }
        : { kind: "transition", to: "BOARD_REVIEW", label: "Send to Board", confirm: "Send this case to the Adoption Board?" };
    case "BOARD_REVIEW":
      return { kind: "board", label: "Record Board decision" };
    case "DEFERRED":
      return { kind: "transition", to: "BOARD_REVIEW", label: "Return to Board", confirm: "Return this case to the Board?" };
    case "APPROVED":
      return foster
        ? { kind: "transition", to: "APPROVED_CARER", label: "Register as carer", confirm: "Register the applicants as approved foster carers?" }
        : { kind: "transition", to: "COURT_PENDING", label: "Refer to court", confirm: "Refer this case to the High Court?" };
    case "COURT_PENDING":
      return { kind: "court", label: "Record court order" };
    case "ORDER_GRANTED":
      return { kind: "transition", to: "CLOSED", label: "Close case", confirm: "Close this case?" };
    default:
      return { kind: "none", label: "No further action" };
  }
}

// ─────────────── Form A option lists ───────────────

export const CASE_CATEGORIES = [
  { value: "LOCAL", label: "Local" },
  { value: "OVERSEAS_GUYANESE", label: "International: overseas-based Guyanese" },
  { value: "NON_GUYANESE", label: "International: non-Guyanese" },
] as const;
export type CaseCategory = (typeof CASE_CATEGORIES)[number]["value"];
export const CASE_CATEGORY_LABEL: Record<string, string> = Object.fromEntries(
  CASE_CATEGORIES.map((c) => [c.value, c.label])
);

export const MARITAL_STATUSES = [
  { value: "SINGLE", label: "Single" },
  { value: "MARRIED", label: "Married" },
  { value: "SEPARATED", label: "Separated" },
  { value: "DIVORCED", label: "Divorced" },
  { value: "WIDOWED", label: "Widowed" },
  { value: "COMMON_LAW", label: "Common-law" },
] as const;
export const MARITAL_LABEL: Record<string, string> = Object.fromEntries(
  MARITAL_STATUSES.map((c) => [c.value, c.label])
);

export const SEX_OPTIONS = [
  { value: "MALE", label: "Male" },
  { value: "FEMALE", label: "Female" },
] as const;

export const MEDICAL_SUBJECT_LABEL: Record<string, string> = {
  APPLICANT: "Applicant",
  SPOUSE: "Spouse",
  CHILD: "Child",
};

/** Declaration wording copied from CPA Form A (Revised Application form, 2025). */
export const DECLARATION_A =
  "I/We have not made or attempted to make or give a payment or reward for the adoption of the above-named child/children. I/We was/were not coerced or manipulated and it is of my/our free will that I/we make this application.";
export const DECLARATION_B =
  "The information provided is true to the best of my/our knowledge.";

export const MAX_CHILDREN = 4;

/** "K. S." style masking for child names in lists. Full names only in the case file. */
export function maskName(first: string | null | undefined, last: string | null | undefined): string {
  const f = (first ?? "").trim();
  const l = (last ?? "").trim();
  return [f ? `${f[0].toUpperCase()}.` : "", l ? `${l[0].toUpperCase()}.` : ""].filter(Boolean).join(" ") || "—";
}
