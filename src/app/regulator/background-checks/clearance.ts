// Police clearance display, mapped from the stored background-check status
// codes (kept from the original build). Pure constants.

export type ClearanceStage = "REQUESTED" | "WITH_POLICE" | "CLEARED" | "NOT_CLEARED" | "APPEAL" | "EXPIRED";

export function clearanceStage(status: string): ClearanceStage {
  switch (status) {
    case "LIVESCAN_SCHEDULED":
    case "BIOMETRICS_CAPTURED":
    case "SEARCHES_IN_PROGRESS":
      return "WITH_POLICE";
    case "DETERMINATION_NATIONAL":
    case "DETERMINATION_COMPREHENSIVE":
      return "CLEARED";
    case "UNSATISFACTORY":
      return "NOT_CLEARED";
    case "APPEAL_FILED":
      return "APPEAL";
    case "EXPIRED":
      return "EXPIRED";
    default:
      return "REQUESTED";
  }
}

export const CLEARANCE_LABEL: Record<ClearanceStage, string> = {
  REQUESTED: "Requested",
  WITH_POLICE: "With the police",
  CLEARED: "Cleared",
  NOT_CLEARED: "Not cleared",
  APPEAL: "Under appeal",
  EXPIRED: "Expired",
};

export const CLEARANCE_TONE: Record<ClearanceStage, "info" | "success" | "danger" | "warn" | "neutral"> = {
  REQUESTED: "info",
  WITH_POLICE: "info",
  CLEARED: "success",
  NOT_CLEARED: "danger",
  APPEAL: "warn",
  EXPIRED: "neutral",
};

export const PERSON_TYPE: Record<string, string> = {
  DIRECTOR: "Centre director",
  EMPLOYEE: "Staff member",
  RESIDENT_17PLUS: "Household member",
};

/** Readable event note: hides raw determination codes stored by the legacy seed. */
export function clearanceNote(note: string | null): string | null {
  if (!note) return note;
  return note
    .replace(/^\w+ determination — SATISFACTORY$/, "Cleared by the police")
    .replace(/^Unsatisfactory determination · /, "")
    .replace(/Applicant may appeal to the CPA\./, "The person may appeal to the CPA.");
}
