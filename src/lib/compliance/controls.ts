/**
 * Security and data-protection control catalogue: the rows the
 * /admin/compliance pages render, grouped by control area.
 *
 * The areas are a neutral, plain-English set (no foreign regulatory
 * frameworks). Guyana's Data Protection Act 2023 (Act No. 18 of 2023) is
 * referenced as a review item only: its commencement and any obligations
 * for this portal are to be confirmed with the Ministry's legal team.
 *
 * Status is honest about the demo:
 *   IMPLEMENTED     in place and exercised by the running app
 *   PLACEHOLDER     started: a register or hook exists, the process does not
 *   PLANNED         not started
 *   INHERITED       provided by the hosting platform (none claimed in the demo)
 *   COMPENSATING    an agreed alternative control
 *   NOT_APPLICABLE  out of scope
 *
 * The DB column is still called `framework`; it now holds an area code.
 */

export type ImplementationStatus =
  | "PLACEHOLDER"
  | "PLANNED"
  | "IMPLEMENTED"
  | "INHERITED"
  | "COMPENSATING"
  | "NOT_APPLICABLE";

export type ControlArea =
  | "DATA_PROTECTION"
  | "ACCESS"
  | "AUDIT"
  | "INCIDENTS"
  | "SUPPLIERS"
  | "CHANGE"
  | "RESILIENCE";

export interface ControlSeed {
  framework: ControlArea;
  controlCode: string;
  family?: string;
  title: string;
  description: string;
  implementationStatus: ImplementationStatus;
  inheritedFrom?: string;
  notes?: string;
}

export const CONTROL_CATALOG: ControlSeed[] = [
  // ─── Data protection ─────────────────────────────────────────────
  { framework: "DATA_PROTECTION", controlCode: "DP-01", title: "Personal data inventory", description: "Fields holding personal data are listed with the reason held and retention period.", implementationStatus: "PLACEHOLDER", notes: "Licensing, subsidy and account fields listed. Adoption, referral and protection fields still to add." },
  { framework: "DATA_PROTECTION", controlCode: "DP-02", title: "Masking in logs", description: "Personal values recorded inside audit entries are masked or hidden before they are written.", implementationStatus: "IMPLEMENTED", notes: "The signed-in user's email is kept, so each entry shows who acted." },
  { framework: "DATA_PROTECTION", controlCode: "DP-03", title: "Encryption of stored personal data", description: "Field-level encryption of personal data in the database.", implementationStatus: "PLANNED", notes: "Not in place in this demo. The code has a placeholder only." },
  { framework: "DATA_PROTECTION", controlCode: "DP-04", title: "Requests to see or correct personal data", description: "A way for a person to ask for a copy of, or a correction to, their data.", implementationStatus: "PLANNED" },
  { framework: "DATA_PROTECTION", controlCode: "DP-05", title: "Retention schedule", description: "How long each kind of record is kept, and what happens after.", implementationStatus: "PLACEHOLDER", notes: "Schedule recorded; no automatic clean-up yet." },
  { framework: "DATA_PROTECTION", controlCode: "DP-06", title: "Data Protection Act 2023 review", description: "Legal review of the portal against Guyana's Data Protection Act 2023.", implementationStatus: "PLANNED", notes: "To be done with the Ministry's legal team before go-live." },

  // ─── Access control ──────────────────────────────────────────────
  { framework: "ACCESS", controlCode: "AC-01", title: "Role-based access", description: "Each page and action checks the user's role (provider, officer, inspector, parent, administrator).", implementationStatus: "IMPLEMENTED" },
  { framework: "ACCESS", controlCode: "AC-02", title: "Region scoping", description: "Officers and inspectors only see records in the regions they cover.", implementationStatus: "IMPLEMENTED" },
  { framework: "ACCESS", controlCode: "AC-03", title: "Password storage", description: "Passwords are stored as one-way hashes, never as plain text.", implementationStatus: "IMPLEMENTED" },
  { framework: "ACCESS", controlCode: "AC-04", title: "Two-step sign-in for staff", description: "A second sign-in step for officers, inspectors and administrators.", implementationStatus: "PLANNED" },
  { framework: "ACCESS", controlCode: "AC-05", title: "Quarterly access reviews", description: "Each quarter, a manager confirms who still needs access.", implementationStatus: "PLACEHOLDER", notes: "Register in place; reviews recorded by hand." },

  // ─── Audit log ───────────────────────────────────────────────────
  { framework: "AUDIT", controlCode: "AU-01", title: "Audit log of key actions", description: "Sign-ins, document reviews, status changes and licence issues are logged.", implementationStatus: "IMPLEMENTED" },
  { framework: "AUDIT", controlCode: "AU-02", title: "Tamper evidence", description: "Each log entry is chained to the one before, so edits or deletions can be detected.", implementationStatus: "IMPLEMENTED", notes: "Checked each time the Audit log page opens." },
  { framework: "AUDIT", controlCode: "AU-03", title: "Off-site copy of the log", description: "A second, read-only copy of the audit log kept away from the main database.", implementationStatus: "PLANNED" },

  // ─── Incidents ───────────────────────────────────────────────────
  { framework: "INCIDENTS", controlCode: "IR-01", title: "Incident register", description: "Security incidents are recorded with their status and impact.", implementationStatus: "PLACEHOLDER", notes: "Register only; no alerting yet." },
  { framework: "INCIDENTS", controlCode: "IR-02", title: "Breach response steps", description: "Who to tell, and when, if personal data is exposed.", implementationStatus: "PLANNED", notes: "To be agreed with the Ministry." },

  // ─── Suppliers ───────────────────────────────────────────────────
  { framework: "SUPPLIERS", controlCode: "SP-01", title: "Supplier register", description: "Every outside service that handles portal data is listed.", implementationStatus: "PLACEHOLDER" },
  { framework: "SUPPLIERS", controlCode: "SP-02", title: "Data-sharing agreements", description: "A signed agreement with each supplier that handles personal data.", implementationStatus: "PLANNED" },

  // ─── Change control ──────────────────────────────────────────────
  { framework: "CHANGE", controlCode: "CH-01", title: "Change approval", description: "Changes to fees, payments or personal-data handling need approval from a second person.", implementationStatus: "PLACEHOLDER", notes: "Register in place; approval not enforced by the app." },
  { framework: "CHANGE", controlCode: "CH-02", title: "Settings pages for administrators only", description: "Fee, rule and standards pages open only for administrators.", implementationStatus: "IMPLEMENTED", notes: "Editing settings in the portal is not yet available." },

  // ─── Backup and hosting ──────────────────────────────────────────
  { framework: "RESILIENCE", controlCode: "RS-01", title: "Database backups", description: "Regular backups with tested restores.", implementationStatus: "PLANNED", notes: "Depends on the chosen hosting. Not set up in this demo." },
  { framework: "RESILIENCE", controlCode: "RS-02", title: "Secure connection (HTTPS)", description: "All traffic to the portal is encrypted in transit.", implementationStatus: "PLANNED", notes: "Set up at hosting. The demo runs locally." },
];

export const AREA_ORDER: ControlArea[] = [
  "DATA_PROTECTION",
  "ACCESS",
  "AUDIT",
  "INCIDENTS",
  "SUPPLIERS",
  "CHANGE",
  "RESILIENCE",
];

export const FRAMEWORK_LABEL: Record<ControlArea, string> = {
  DATA_PROTECTION: "Data protection",
  ACCESS: "Access control",
  AUDIT: "Audit log",
  INCIDENTS: "Incidents",
  SUPPLIERS: "Suppliers",
  CHANGE: "Change control",
  RESILIENCE: "Backup and hosting",
};

export function isControlArea(v: string): v is ControlArea {
  return (AREA_ORDER as string[]).includes(v);
}

export const STATUS_LABEL: Record<ImplementationStatus, string> = {
  IMPLEMENTED: "In place",
  PLACEHOLDER: "Started",
  PLANNED: "Planned",
  INHERITED: "From hosting",
  COMPENSATING: "Alternative",
  NOT_APPLICABLE: "Not applicable",
};

export const STATUS_TONE: Record<ImplementationStatus, "neutral" | "info" | "warn" | "success" | "danger"> = {
  PLACEHOLDER: "warn",
  PLANNED: "neutral",
  IMPLEMENTED: "success",
  INHERITED: "info",
  COMPENSATING: "warn",
  NOT_APPLICABLE: "neutral",
};
