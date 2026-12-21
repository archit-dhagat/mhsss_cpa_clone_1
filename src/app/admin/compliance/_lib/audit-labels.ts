// Plain-words labels for audit log rows: shared by the audit log page, its
// CSV export and the admin overview.

export const ACTION_LABEL: Record<string, string> = {
  LOGIN: "Signed in",
  LOGOUT: "Signed out",
  LOGIN_FAILED: "Sign-in failed",
  READ: "Viewed",
  WRITE: "Changed",
  DECISION: "Decision",
  EXPORT: "Exported",
  DELETE: "Deleted",
  PERMISSION_DENIED: "Access blocked",
};

export const OUTCOME: Record<string, { label: string; tone: "success" | "warn" | "danger" }> = {
  SUCCESS: { label: "Success", tone: "success" },
  DENIED: { label: "Blocked", tone: "warn" },
  ERROR: { label: "Error", tone: "danger" },
};

export const RESOURCE_LABEL: Record<string, string> = {
  License: "Licence",
  User: "Account",
  Setting: "Setting",
  AuditLog: "Audit log",
  CapsApplication: "Subsidy case",
  AdoptionApplication: "Adoption case",
  AdoptionBoardDecision: "Adoption board decision",
  AdoptionCourtOrder: "Adoption court order",
  AdoptionHomeStudy: "Adoption home study",
  AdoptionNote: "Adoption note",
  ChildReferral: "Referral",
  ProtectionCase: "Protection case",
  Inspection: "Assessment",
  Application: "Licence application",
  ApplicationDraft: "Draft application",
  Document: "Document",
  CentreStaff: "Centre staff member",
  TrainingCourse: "Training course",
  TrainingRecord: "Training record",
  TrainingSyncRun: "Training sync",
};

/** Security incident categories, in plain words. */
export const INCIDENT_CATEGORY: Record<string, string> = {
  PHISHING: "Phishing email",
  MALWARE: "Malware",
  UNAUTH_ACCESS: "Unauthorised sign-in attempts",
  DATA_EXFIL: "Data taken",
  LOST_DEVICE: "Lost device",
  INSIDER: "Staff misuse",
};

/** "OPEN_ITEM" → "Open item". */
function plainWords(v: string): string {
  const s = v.toLowerCase().replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function actionLabel(action: string): string {
  return ACTION_LABEL[action] ?? plainWords(action);
}

export function resourceLabel(resourceType: string): string {
  // Unlisted types: "TrainingCourse" → "Training course".
  return RESOURCE_LABEL[resourceType] ?? plainWords(resourceType.replace(/([a-z])([A-Z])/g, "$1_$2"));
}
