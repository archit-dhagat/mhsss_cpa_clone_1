// Assessment reference data for the Performance Monitoring Assessment
// (Regulation 19) against the Early Childhood Development Minimum Service
// Standards (Regulation 18). Pure constants: safe in client components.
//
// ILLUSTRATIVE: the CPA has not published the area list used on its
// assessment form. These areas are placeholders for the demo, to confirm
// with the CPA. No clause numbers are given on purpose.

export interface StandardArea {
  code: string;
  label: string;
  /** Example points an inspector looks at. Shown behind the "i" only. */
  examples: string[];
}

export const STANDARD_AREAS: StandardArea[] = [
  {
    code: "PREMISES",
    label: "Premises and safety",
    examples: ["Indoor and outdoor space per child", "Safe equipment and play areas", "Secure entry and exit"],
  },
  {
    code: "HEALTH",
    label: "Health, hygiene and nutrition",
    examples: ["Clean toilets and nappy areas", "Food handling and meals", "Medicines stored and recorded"],
  },
  {
    code: "STAFFING",
    label: "Staffing and ratios",
    examples: ["Staff-to-child ratios", "Group sizes", "Police clearances and training on file"],
  },
  {
    code: "PROTECTION",
    label: "Child protection and behaviour",
    examples: ["No physical punishment", "Safeguarding policy known to staff", "Sign-in and collection by named adults"],
  },
  {
    code: "LEARNING",
    label: "Learning and play",
    examples: ["Daily routine and activities", "Age-appropriate materials", "Rest and sleep arrangements"],
  },
  {
    code: "EMERGENCY",
    label: "Fire and emergency readiness",
    examples: ["Fire drills recorded", "Extinguishers and exits", "First aid kit and trained staff"],
  },
  {
    code: "RECORDS",
    label: "Records and administration",
    examples: ["Child and parent records", "Attendance register", "Licence displayed"],
  },
];

export function standardAreaLabel(code: string | null | undefined): string {
  if (!code) return "—";
  return STANDARD_AREAS.find((a) => a.code === code)?.label ?? code;
}

/** Finding severity as stored (A–D) → plain label. Only B and D are used by the form. */
export const FINDING_LEVEL = {
  MINOR: { severity: "B", correctable: true, label: "Needs correction" },
  SERIOUS: { severity: "D", correctable: false, label: "Serious" },
} as const;

export function findingLevelLabel(severity: string): string {
  return severity === "C" || severity === "D" ? "Serious" : "Needs correction";
}

export type AssessmentOutcome = "PASSED" | "PASSED_WITH_DEFICIENCIES" | "FAILED";

export const OUTCOME_LABEL: Record<AssessmentOutcome, string> = {
  PASSED: "Passed",
  PASSED_WITH_DEFICIENCIES: "Compliance notice",
  FAILED: "Failed",
};

export function outcomeLabel(o: string | null | undefined): string {
  if (!o) return "—";
  return OUTCOME_LABEL[o as AssessmentOutcome] ?? o;
}

export const OUTCOME_TONE: Record<AssessmentOutcome, "success" | "warn" | "danger"> = {
  PASSED: "success",
  PASSED_WITH_DEFICIENCIES: "warn",
  FAILED: "danger",
};

/** Suggested outcome from the recorded findings (the inspector decides). */
export function suggestOutcome(findings: { severity: string }[]): AssessmentOutcome {
  if (findings.some((f) => f.severity === "C" || f.severity === "D")) return "FAILED";
  if (findings.length > 0) return "PASSED_WITH_DEFICIENCIES";
  return "PASSED";
}

/** External check agencies (Phase 3 ExternalCheck.agency). */
export const AGENCY_LABEL: Record<string, string> = {
  FIRE_SERVICE: "Guyana Fire Service",
  PUBLIC_HEALTH: "Public health",
  BUILDING: "Building approval",
};
