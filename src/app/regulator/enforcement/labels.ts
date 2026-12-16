import { humanStatus } from "@/lib/statuses";

// Guyana wording for the stored adverse-action codes (kept from the original build).
const ACTION: Record<string, string> = {
  CITATION: "Warning",
  FORMAL_NOTICE: "Compliance notice",
  OFFICE_CONFERENCE: "Meeting with the CPA",
  FINE: "Fine",
  RESTRICTED_LICENSE: "Restricted licence",
  SHORT_SUSPENSION: "Short suspension",
  LONG_SUSPENSION: "Suspension",
  REVOCATION: "Licence revocation",
  EMERGENCY_CLOSURE: "Emergency closure",
};

const STATUS: Record<string, string> = {
  RESPONSE_PENDING: "Awaiting response",
  APPEAL_PENDING: "Under appeal",
  RESOLVED_SETTLED: "Resolved",
};

export const actionLabel = (code: string) => ACTION[code] ?? humanStatus(code);
export const caseStatusLabel = (code: string) => STATUS[code] ?? humanStatus(code);
