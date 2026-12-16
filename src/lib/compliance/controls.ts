/**
 * Compliance control catalog — the rows the /admin/compliance page
 * renders.  Drives the auditor's first conversation: "show me how
 * you map to each control."
 *
 * Frameworks covered:
 *   - NIST_800_53        (Rev 5, Moderate Baseline)
 *   - FEDRAMP_MODERATE   (uses 800-53 Mod, plus FedRAMP-specific)
 *   - SOC2               (TSC 2017, Type II)
 *   - SOX_404            (ICFR for licensure-fee revenue)
 *   - PCI_DSS            (4.0)
 *   - HIPAA              (45 CFR §164)
 *   - STATE_PRIVACY      (GA PIPA + analogs)
 *
 * Status semantics:
 *   PLACEHOLDER     — schema/hook exists, real impl pending
 *   PLANNED         — on roadmap, not started
 *   IMPLEMENTED     — wired and exercised at runtime
 *   INHERITED       — provided by FedRAMP-authorized PaaS underneath
 *   COMPENSATING    — alternate control approved by AO/auditor
 *   NOT_APPLICABLE  — out of scope for this system
 */

export type ImplementationStatus =
  | "PLACEHOLDER"
  | "PLANNED"
  | "IMPLEMENTED"
  | "INHERITED"
  | "COMPENSATING"
  | "NOT_APPLICABLE";

export interface ControlSeed {
  framework:
    | "NIST_800_53"
    | "FEDRAMP_MODERATE"
    | "SOC2"
    | "SOX_404"
    | "PCI_DSS"
    | "HIPAA"
    | "STATE_PRIVACY";
  controlCode: string;
  family?: string;
  title: string;
  description: string;
  implementationStatus: ImplementationStatus;
  inheritedFrom?: string;
  notes?: string;
}

export const CONTROL_CATALOG: ControlSeed[] = [
  // ─── NIST 800-53 / FedRAMP Moderate (selected high-traffic families) ─
  { framework: "NIST_800_53", controlCode: "AC-2", family: "Access Control", title: "Account Management", description: "User accounts created/modified/disabled through approved process; reviewed quarterly.", implementationStatus: "PLACEHOLDER", notes: "Quarterly review hook: AccessReview table." },
  { framework: "NIST_800_53", controlCode: "AC-3", family: "Access Control", title: "Access Enforcement", description: "Role-based access enforced in route handlers (REGULATOR vs APPLICANT vs ADMIN).", implementationStatus: "IMPLEMENTED" },
  { framework: "NIST_800_53", controlCode: "AC-6", family: "Access Control", title: "Least Privilege", description: "Per-route role checks; admin-only access for state config + compliance pages.", implementationStatus: "PLACEHOLDER" },
  { framework: "NIST_800_53", controlCode: "AU-2", family: "Audit & Accountability", title: "Event Logging", description: "All privileged operations emit AuditLog rows.", implementationStatus: "PLACEHOLDER", notes: "Hook in lib/compliance/audit.ts" },
  { framework: "NIST_800_53", controlCode: "AU-3", family: "Audit & Accountability", title: "Content of Audit Records", description: "Records include who/what/when/where/outcome; before+after for state changes.", implementationStatus: "PLACEHOLDER" },
  { framework: "NIST_800_53", controlCode: "AU-9", family: "Audit & Accountability", title: "Protection of Audit Information", description: "Hash-chained audit rows; production sinks to immutable cold storage.", implementationStatus: "PLACEHOLDER", notes: "verifyAuditChain() validates integrity." },
  { framework: "NIST_800_53", controlCode: "AU-11", family: "Audit & Accountability", title: "Audit Record Retention", description: "Audit retention ≥ 1 year online + 2 years archive per FedRAMP Mod.", implementationStatus: "PLACEHOLDER", notes: "RetentionPolicy table." },
  { framework: "NIST_800_53", controlCode: "CM-3", family: "Configuration Mgmt", title: "Configuration Change Control", description: "ChangeRequest record required for SOX/PCI/PII-scope changes; SoD enforced.", implementationStatus: "PLACEHOLDER" },
  { framework: "NIST_800_53", controlCode: "CP-9", family: "Contingency Planning", title: "System Backup", description: "Daily encrypted DB snapshots with restore tests quarterly.", implementationStatus: "INHERITED", inheritedFrom: "AWS GovCloud RDS / Azure SQL Gov" },
  { framework: "NIST_800_53", controlCode: "IA-2", family: "Identification & Auth", title: "Identification and Authentication (Organizational Users)", description: "MFA required for REGULATOR/ADMIN/INSPECTOR.", implementationStatus: "PLACEHOLDER", notes: "MFA enforcement TODO in session layer." },
  { framework: "NIST_800_53", controlCode: "IA-5", family: "Identification & Auth", title: "Authenticator Management", description: "Password policy ≥ 12 chars, history 24, complexity per SP 800-63B.", implementationStatus: "PLACEHOLDER" },
  { framework: "NIST_800_53", controlCode: "IR-4", family: "Incident Response", title: "Incident Handling", description: "SecurityIncident register + runbook; CISA reporting within 1hr for CAT-1.", implementationStatus: "PLACEHOLDER" },
  { framework: "NIST_800_53", controlCode: "IR-6", family: "Incident Response", title: "Incident Reporting", description: "Automated CISA reporting hook for CAT-1/2 incidents.", implementationStatus: "PLANNED" },
  { framework: "NIST_800_53", controlCode: "RA-2", family: "Risk Assessment", title: "Security Categorization", description: "Data inventory + classification map.", implementationStatus: "PLACEHOLDER", notes: "DATA_MAP in lib/compliance/classification.ts" },
  { framework: "NIST_800_53", controlCode: "SC-8", family: "System & Comm Protection", title: "Transmission Confidentiality and Integrity", description: "TLS 1.2+ enforced at edge; HSTS preload.", implementationStatus: "INHERITED", inheritedFrom: "Edge/CDN" },
  { framework: "NIST_800_53", controlCode: "SC-12", family: "System & Comm Protection", title: "Cryptographic Key Establishment & Mgmt", description: "KMS-managed keys, rotation logged in EncryptionKey table.", implementationStatus: "PLACEHOLDER" },
  { framework: "NIST_800_53", controlCode: "SC-13", family: "System & Comm Protection", title: "Cryptographic Protection", description: "AES-256-GCM at rest; FIPS-validated modules.", implementationStatus: "PLACEHOLDER", notes: "lib/compliance/encryption.ts is a stub" },
  { framework: "NIST_800_53", controlCode: "SI-12", family: "System & Info Integrity", title: "Information Handling and Retention", description: "Retention policy registry drives nightly purge job.", implementationStatus: "PLACEHOLDER" },

  { framework: "FEDRAMP_MODERATE", controlCode: "CA-7", family: "Assessment & Authorization", title: "Continuous Monitoring", description: "Monthly POA&M updates + quarterly control assessments.", implementationStatus: "PLACEHOLDER", notes: "Poam table" },
  { framework: "FEDRAMP_MODERATE", controlCode: "FRAMP-DEPLOY", family: "Deployment", title: "FedRAMP-authorized hosting", description: "Run only inside an authorized boundary (AWS GovCloud, Azure Gov, GCP Assured).", implementationStatus: "PLANNED", inheritedFrom: "Cloud provider" },

  // ─── SOC 2 Type II — Trust Services Criteria 2017 ───────────────
  { framework: "SOC2", controlCode: "CC1.3", family: "Control Environment", title: "Information Inventory", description: "Maintained data map of PII/PCI/PHI processing.", implementationStatus: "PLACEHOLDER" },
  { framework: "SOC2", controlCode: "CC6.1", family: "Logical Access", title: "Logical access security software / authentication", description: "Role-based access + planned MFA.", implementationStatus: "PLACEHOLDER" },
  { framework: "SOC2", controlCode: "CC6.7", family: "Logical Access", title: "Transmission of sensitive information", description: "TLS in transit; KMS at rest.", implementationStatus: "PLACEHOLDER" },
  { framework: "SOC2", controlCode: "CC7.2", family: "System Operations", title: "Monitor system components for anomalies", description: "Audit-log SIEM integration.", implementationStatus: "PLACEHOLDER" },
  { framework: "SOC2", controlCode: "CC7.4", family: "System Operations", title: "Respond to identified security events", description: "Incident Response runbook + SecurityIncident table.", implementationStatus: "PLACEHOLDER" },
  { framework: "SOC2", controlCode: "CC9.2", family: "Risk Mitigation", title: "Vendor and Business Partner Management", description: "VendorAssessment + annual attestation review.", implementationStatus: "PLACEHOLDER" },

  // ─── SOX 404 (licensure-fee revenue is in-scope) ────────────────
  { framework: "SOX_404", controlCode: "ITGC-CM", family: "Change Mgmt", title: "Change Management", description: "Approvals + SoD for any change that touches fee calculation or payments.", implementationStatus: "PLACEHOLDER", notes: "ChangeRequest table; SoD enforced via requestedBy ≠ approvedBy ≠ deployedBy." },
  { framework: "SOX_404", controlCode: "ITGC-AC", family: "Access Controls", title: "Logical Access — financial path", description: "Only LICENSING/FINANCE roles can modify fee schedules or issue licenses.", implementationStatus: "PLACEHOLDER" },
  { framework: "SOX_404", controlCode: "ITGC-OPS", family: "Operations", title: "Job scheduling & monitoring", description: "Fee-issuance jobs logged and reviewed monthly.", implementationStatus: "PLACEHOLDER" },

  // ─── PCI DSS 4.0 (only the requirements that apply when we add card processing) ─
  { framework: "PCI_DSS", controlCode: "Req-3.4", family: "Protect Stored Account Data", title: "Render PAN unreadable", description: "PAN never enters our DB; only vault token + last4.", implementationStatus: "PLACEHOLDER", notes: "PaymentToken model" },
  { framework: "PCI_DSS", controlCode: "Req-4.1", family: "Protect in Transit", title: "Strong cryptography for transmissions", description: "Browser-to-vault iframe over TLS 1.2+.", implementationStatus: "PLANNED" },
  { framework: "PCI_DSS", controlCode: "Req-10", family: "Logging & Monitoring", title: "Log and monitor access", description: "AuditLog covers payment-token reads/writes.", implementationStatus: "PLACEHOLDER" },
  { framework: "PCI_DSS", controlCode: "Req-12.8", family: "Service Providers", title: "Manage third parties", description: "VendorAssessment row per payment processor with AOC on file.", implementationStatus: "PLACEHOLDER" },

  // ─── HIPAA (applies if child screening data is shared from a covered entity) ─
  { framework: "HIPAA", controlCode: "164.308(a)(1)", family: "Administrative", title: "Security Management Process", description: "Risk analysis + risk management.", implementationStatus: "PLACEHOLDER" },
  { framework: "HIPAA", controlCode: "164.312(a)(1)", family: "Technical", title: "Access Control", description: "Unique user IDs + automatic logoff.", implementationStatus: "PLACEHOLDER" },
  { framework: "HIPAA", controlCode: "164.312(e)(1)", family: "Technical", title: "Transmission Security", description: "TLS + integrity controls.", implementationStatus: "INHERITED" },

  // ─── State Privacy (GA PIPA / analogs) ──────────────────────────
  { framework: "STATE_PRIVACY", controlCode: "GA-OCGA-10-1-911", family: "Breach Notification", title: "Breach notification to AG", description: "Notify GA Attorney General within statutory timeframe for breach affecting 250+ residents.", implementationStatus: "PLACEHOLDER" },
  { framework: "STATE_PRIVACY", controlCode: "DSAR", family: "Data Subject Rights", title: "Data Subject Access Requests", description: "Receive, verify, fulfill access/delete/correct requests within 45 days.", implementationStatus: "PLACEHOLDER", notes: "DataSubjectRequest table" },
];

export const FRAMEWORK_LABEL: Record<string, string> = {
  NIST_800_53: "NIST 800-53 Rev 5",
  FEDRAMP_MODERATE: "FedRAMP Moderate",
  SOC2: "SOC 2 Type II",
  SOX_404: "SOX 404",
  PCI_DSS: "PCI DSS 4.0",
  HIPAA: "HIPAA",
  STATE_PRIVACY: "State Privacy",
};

export const STATUS_TONE: Record<ImplementationStatus, "neutral" | "info" | "warn" | "success" | "danger"> = {
  PLACEHOLDER: "warn",
  PLANNED: "info",
  IMPLEMENTED: "success",
  INHERITED: "info",
  COMPENSATING: "warn",
  NOT_APPLICABLE: "neutral",
};
