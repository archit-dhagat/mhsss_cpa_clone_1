/**
 * Data classification map: the single source of truth for sensitivity
 * tags. Every (table, field) that holds personal or confidential data
 * belongs here. The audit helper, the masking helper and the
 * /admin/compliance/data-map page all read from this map, and the seed
 * mirrors it into the DataClassification table.
 *
 * Retention periods are illustrative (7 years for licensing and subsidy
 * records, 5 years for clearance results) until the agency's records
 * schedule is confirmed.
 */

export type Classification =
  | "PUBLIC"
  | "INTERNAL"
  | "CONFIDENTIAL"
  | "PII"
  // Legacy tags still accepted by audit() callers; not used in the map.
  | "PCI"
  | "PHI"
  | "FTI"
  | "CJI";

export type LegalBasis = "CONSENT" | "CONTRACT" | "LEGAL_OBLIGATION" | "LEGITIMATE_INTEREST";

/**
 * Kept for the DataClassification.encryptionMode column. The demo has no
 * field-level encryption (see encryption.ts), so the map records NONE and
 * the UI does not show this column.
 */
export type EncryptionMode = "NONE" | "AT_REST_DB" | "KMS" | "TOKENIZED" | "EXTERNAL_VAULT";

export interface FieldClassification {
  table: string;
  field: string;
  category: Classification;
  legalBasis: LegalBasis;
  retentionDays: number | null;
  encryptionMode: EncryptionMode;
  /** Masking strategy applied when this field is logged or exported. */
  maskingRule?: "first1+lastN" | "domain" | "redact" | "none";
  notes?: string;
}

const SEVEN_YEARS = 2555; // illustrative
const FIVE_YEARS = 1825; // illustrative

export const DATA_MAP: FieldClassification[] = [
  // ─── User accounts ──────────────────────────────────────────────
  { table: "User", field: "email", category: "PII", legalBasis: "CONTRACT", retentionDays: SEVEN_YEARS, encryptionMode: "NONE", maskingRule: "domain" },
  { table: "User", field: "name", category: "PII", legalBasis: "CONTRACT", retentionDays: SEVEN_YEARS, encryptionMode: "NONE", maskingRule: "first1+lastN" },
  { table: "User", field: "passwordHash", category: "CONFIDENTIAL", legalBasis: "CONTRACT", retentionDays: null, encryptionMode: "NONE", maskingRule: "redact", notes: "One-way hash; never logged." },

  // ─── Licence applications and centres ───────────────────────────
  { table: "Application", field: "contactEmail", category: "PII", legalBasis: "LEGAL_OBLIGATION", retentionDays: SEVEN_YEARS, encryptionMode: "NONE", maskingRule: "domain" },
  { table: "Application", field: "contactPhone", category: "PII", legalBasis: "LEGAL_OBLIGATION", retentionDays: SEVEN_YEARS, encryptionMode: "NONE", maskingRule: "first1+lastN" },
  { table: "Application", field: "addressLine1", category: "PII", legalBasis: "LEGAL_OBLIGATION", retentionDays: SEVEN_YEARS, encryptionMode: "NONE", maskingRule: "first1+lastN" },
  { table: "Facility", field: "phone", category: "PUBLIC", legalBasis: "LEGAL_OBLIGATION", retentionDays: SEVEN_YEARS, encryptionMode: "NONE", maskingRule: "none", notes: "Shown in the public directory." },
  { table: "Facility", field: "email", category: "PUBLIC", legalBasis: "LEGAL_OBLIGATION", retentionDays: SEVEN_YEARS, encryptionMode: "NONE", maskingRule: "none", notes: "Shown in the public directory." },

  // ─── Staff police clearances ────────────────────────────────────
  { table: "BackgroundCheck", field: "ueid", category: "CONFIDENTIAL", legalBasis: "LEGAL_OBLIGATION", retentionDays: FIVE_YEARS, encryptionMode: "NONE", maskingRule: "redact", notes: "Clearance reference." },
  { table: "BackgroundCheck", field: "reasonText", category: "CONFIDENTIAL", legalBasis: "LEGAL_OBLIGATION", retentionDays: FIVE_YEARS, encryptionMode: "NONE", maskingRule: "redact", notes: "Clearance detail; officers only." },
  { table: "BackgroundCheck", field: "outcome", category: "CONFIDENTIAL", legalBasis: "LEGAL_OBLIGATION", retentionDays: FIVE_YEARS, encryptionMode: "NONE", maskingRule: "none" },

  // ─── Childcare subsidy ──────────────────────────────────────────
  { table: "CapsApplication", field: "parentPhone", category: "PII", legalBasis: "LEGAL_OBLIGATION", retentionDays: SEVEN_YEARS, encryptionMode: "NONE", maskingRule: "first1+lastN" },
  { table: "CapsApplication", field: "employerName", category: "PII", legalBasis: "LEGAL_OBLIGATION", retentionDays: SEVEN_YEARS, encryptionMode: "NONE", maskingRule: "redact" },
  { table: "CapsChild", field: "firstName", category: "PII", legalBasis: "LEGAL_OBLIGATION", retentionDays: SEVEN_YEARS, encryptionMode: "NONE", maskingRule: "first1+lastN", notes: "A child's data." },
  { table: "CapsChild", field: "lastName", category: "PII", legalBasis: "LEGAL_OBLIGATION", retentionDays: SEVEN_YEARS, encryptionMode: "NONE", maskingRule: "first1+lastN", notes: "A child's data." },
  { table: "CapsChild", field: "dateOfBirth", category: "PII", legalBasis: "LEGAL_OBLIGATION", retentionDays: SEVEN_YEARS, encryptionMode: "NONE", maskingRule: "redact", notes: "A child's data." },

  // ─── Documents ──────────────────────────────────────────────────
  { table: "Document", field: "fileName", category: "INTERNAL", legalBasis: "LEGAL_OBLIGATION", retentionDays: SEVEN_YEARS, encryptionMode: "NONE", maskingRule: "none" },

  // ─── Payment references (placeholder code; card payments are not live) ─
  { table: "PaymentToken", field: "token", category: "CONFIDENTIAL", legalBasis: "CONTRACT", retentionDays: SEVEN_YEARS, encryptionMode: "NONE", maskingRule: "redact", notes: "Not used in the demo." },
  { table: "PaymentToken", field: "last4", category: "CONFIDENTIAL", legalBasis: "CONTRACT", retentionDays: SEVEN_YEARS, encryptionMode: "NONE", maskingRule: "redact", notes: "Not used in the demo." },
];

export const CLASSIFICATION_LABEL: Record<Classification, string> = {
  PUBLIC: "Public",
  INTERNAL: "Internal",
  CONFIDENTIAL: "Confidential",
  PII: "Personal",
  PCI: "Payment",
  PHI: "Health",
  FTI: "Financial",
  CJI: "Police record",
};

export const CLASSIFICATION_TONE: Record<Classification, "neutral" | "info" | "warn" | "danger"> = {
  PUBLIC: "neutral",
  INTERNAL: "info",
  CONFIDENTIAL: "danger",
  PII: "warn",
  PCI: "danger",
  PHI: "danger",
  FTI: "danger",
  CJI: "danger",
};

export const LEGAL_BASIS_LABEL: Record<LegalBasis, string> = {
  CONSENT: "Consent",
  CONTRACT: "Account use",
  LEGAL_OBLIGATION: "Required by law",
  LEGITIMATE_INTEREST: "Agency need",
};

export const MASKING_LABEL: Record<string, string> = {
  "first1+lastN": "Partly masked",
  domain: "Partly masked",
  redact: "Hidden",
  none: "Not masked",
};

export function classify(table: string, field: string): FieldClassification | undefined {
  return DATA_MAP.find((f) => f.table === table && f.field === field);
}
