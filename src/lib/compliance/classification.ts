/**
 * Data Classification Map — single source of truth for sensitivity tags.
 *
 * Every (table, field) tuple that touches confidential, PII, PCI, or
 * PHI data MUST appear here.  The audit helper, masking helper, and
 * /admin/compliance/data-map page all read from this map.
 *
 * Implementation note: the DataClassification *table* is the
 * persisted audit-of-record version of this map.  The seed script
 * mirrors the constants below into the table so an auditor exporting
 * the data inventory always sees the same view we use at runtime.
 *
 * Maps to:
 *   - NIST 800-53 RA-2 (security categorization)
 *   - NIST 800-53 PM-5 (information inventory)
 *   - SOC 2 CC1.3 / CC2.1
 *   - FedRAMP Moderate baseline
 *   - GA PIPA / CCPA / CPRA inventory requirements
 */

export type Classification =
  | "PUBLIC"
  | "INTERNAL"
  | "CONFIDENTIAL"
  | "PII"
  | "PCI"
  | "PHI"
  | "FTI"   // Federal Tax Information
  | "CJI";  // Criminal Justice Information (CJIS-controlled)

export type LegalBasis =
  | "CONSENT"
  | "CONTRACT"
  | "LEGAL_OBLIGATION"
  | "LEGITIMATE_INTEREST";

export type EncryptionMode =
  | "NONE"
  | "AT_REST_DB"      // SQLite/PG TDE — adequate for INTERNAL
  | "KMS"             // envelope encryption via KMS — required for PII/PHI
  | "TOKENIZED"       // value replaced with token (PCI flow)
  | "EXTERNAL_VAULT"; // value never enters our DB (CJI fingerprint payloads)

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

export const DATA_MAP: FieldClassification[] = [
  // ─── User accounts ──────────────────────────────────────────────
  { table: "User", field: "email", category: "PII", legalBasis: "CONTRACT", retentionDays: 2555, encryptionMode: "KMS", maskingRule: "domain" },
  { table: "User", field: "name", category: "PII", legalBasis: "CONTRACT", retentionDays: 2555, encryptionMode: "KMS", maskingRule: "first1+lastN" },
  { table: "User", field: "passwordHash", category: "CONFIDENTIAL", legalBasis: "CONTRACT", retentionDays: null, encryptionMode: "KMS", maskingRule: "redact", notes: "bcrypt; never log raw" },

  // ─── Applicants & facilities (PII) ──────────────────────────────
  { table: "Application", field: "contactEmail", category: "PII", legalBasis: "LEGAL_OBLIGATION", retentionDays: 2555, encryptionMode: "KMS", maskingRule: "domain" },
  { table: "Application", field: "contactPhone", category: "PII", legalBasis: "LEGAL_OBLIGATION", retentionDays: 2555, encryptionMode: "KMS", maskingRule: "first1+lastN" },
  { table: "Application", field: "addressLine1", category: "PII", legalBasis: "LEGAL_OBLIGATION", retentionDays: 2555, encryptionMode: "KMS", maskingRule: "first1+lastN" },
  { table: "Facility", field: "phone", category: "PII", legalBasis: "LEGAL_OBLIGATION", retentionDays: 2555, encryptionMode: "KMS", maskingRule: "first1+lastN" },
  { table: "Facility", field: "email", category: "PII", legalBasis: "LEGAL_OBLIGATION", retentionDays: 2555, encryptionMode: "KMS", maskingRule: "domain" },

  // ─── Background checks (CJI per CJIS Security Policy) ───────────
  { table: "BackgroundCheck", field: "ueid", category: "CJI", legalBasis: "LEGAL_OBLIGATION", retentionDays: 1825, encryptionMode: "EXTERNAL_VAULT", maskingRule: "redact", notes: "FBI-controlled identifier; CJIS scope" },
  { table: "BackgroundCheck", field: "reasonText", category: "CJI", legalBasis: "LEGAL_OBLIGATION", retentionDays: 1825, encryptionMode: "KMS", maskingRule: "redact", notes: "Adjudication detail — CJIS scope" },
  { table: "BackgroundCheck", field: "outcome", category: "CONFIDENTIAL", legalBasis: "LEGAL_OBLIGATION", retentionDays: 1825, encryptionMode: "AT_REST_DB", maskingRule: "none" },

  // ─── CAPS subsidy household data (PII + FTI when verified via IRS) ─
  { table: "CapsApplication", field: "monthlyIncome", category: "FTI", legalBasis: "LEGAL_OBLIGATION", retentionDays: 2555, encryptionMode: "KMS", maskingRule: "redact", notes: "If sourced from IRS via state DOL match, FTI applies (Pub 1075)" },
  { table: "CapsApplication", field: "householdSize", category: "PII", legalBasis: "LEGAL_OBLIGATION", retentionDays: 2555, encryptionMode: "KMS", maskingRule: "none" },
  { table: "CapsChild", field: "firstName", category: "PII", legalBasis: "LEGAL_OBLIGATION", retentionDays: 2555, encryptionMode: "KMS", maskingRule: "first1+lastN", notes: "Minor's PII — heightened protection" },
  { table: "CapsChild", field: "lastName", category: "PII", legalBasis: "LEGAL_OBLIGATION", retentionDays: 2555, encryptionMode: "KMS", maskingRule: "first1+lastN" },
  { table: "CapsChild", field: "dateOfBirth", category: "PII", legalBasis: "LEGAL_OBLIGATION", retentionDays: 2555, encryptionMode: "KMS", maskingRule: "redact" },

  // ─── Child screening results (PHI when from a licensed provider) ─
  { table: "ChildScreening", field: "childFirstName", category: "PHI", legalBasis: "LEGAL_OBLIGATION", retentionDays: 2190, encryptionMode: "KMS", maskingRule: "first1+lastN" },
  { table: "ChildScreening", field: "childLastName", category: "PHI", legalBasis: "LEGAL_OBLIGATION", retentionDays: 2190, encryptionMode: "KMS", maskingRule: "first1+lastN" },
  { table: "ChildScreening", field: "childDob", category: "PHI", legalBasis: "LEGAL_OBLIGATION", retentionDays: 2190, encryptionMode: "KMS", maskingRule: "redact" },
  { table: "ChildScreening", field: "result", category: "PHI", legalBasis: "LEGAL_OBLIGATION", retentionDays: 2190, encryptionMode: "AT_REST_DB", maskingRule: "none" },

  // ─── Documents (variable — assume CONFIDENTIAL at minimum) ──────
  { table: "Document", field: "fileName", category: "INTERNAL", legalBasis: "CONTRACT", retentionDays: 2555, encryptionMode: "AT_REST_DB", maskingRule: "none" },

  // ─── Payments (PCI scope — token only; PAN never reaches DB) ────
  { table: "PaymentToken", field: "token", category: "PCI", legalBasis: "CONTRACT", retentionDays: 2555, encryptionMode: "TOKENIZED", maskingRule: "redact" },
  { table: "PaymentToken", field: "last4", category: "PCI", legalBasis: "CONTRACT", retentionDays: 2555, encryptionMode: "AT_REST_DB", maskingRule: "redact", notes: "Last 4 of PAN is the only PAN-derived value allowed at rest" },
];

export const CLASSIFICATION_TONE: Record<Classification, "neutral" | "info" | "warn" | "danger"> = {
  PUBLIC: "neutral",
  INTERNAL: "info",
  CONFIDENTIAL: "warn",
  PII: "warn",
  PCI: "danger",
  PHI: "danger",
  FTI: "danger",
  CJI: "danger",
};

export function classify(table: string, field: string): FieldClassification | undefined {
  return DATA_MAP.find((f) => f.table === table && f.field === field);
}
