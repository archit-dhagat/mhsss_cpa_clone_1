// Canonical document kinds for the application packet.
// CCLC = Child Care Learning Center, FCCLH = Family Child Care Learning Home.

export type LicenseType = "CCLC" | "FCCLH";

export interface DocKind {
  code: string;
  label: string;
  description: string;
  required: { CCLC: boolean; FCCLH: boolean };
  group: "Identity" | "Training" | "Background" | "Facility" | "External";
}

export const DOCUMENT_KINDS: DocKind[] = [
  {
    code: "IDENTITY_AFFIDAVIT",
    label: "Lawful presence affidavit + secure ID",
    description: "Notarized affidavit and a copy of a secure government-issued photo ID.",
    required: { CCLC: true, FCCLH: true },
    group: "Identity",
  },
  {
    code: "OWNERSHIP_PROOF",
    label: "Proof of ownership or lease",
    description: "Lease agreement (with landlord signature) OR proof of property ownership (tax bill).",
    required: { CCLC: true, FCCLH: true },
    group: "Identity",
  },
  {
    code: "CORPORATE_DOCS",
    label: "Corporate / partnership documents",
    description: "Articles of incorporation, by-laws, partnership agreement, or LLC operating agreement (as applicable).",
    required: { CCLC: false, FCCLH: false },
    group: "Identity",
  },
  {
    code: "LOM_CERTIFICATE",
    label: "Licensure Orientation Meeting (LOM) certificate",
    description: "Certificate of completion for the LOM provided by the licensing agency.",
    required: { CCLC: true, FCCLH: true },
    group: "Training",
  },
  {
    code: "DIRECTOR_TRAINING",
    label: "Director / pre-service training",
    description: "CCLC: 40-hour Director training certificate. FCCLH: 10-hour pre-service training across the Five Areas.",
    required: { CCLC: true, FCCLH: true },
    group: "Training",
  },
  {
    code: "CPR_FIRST_AID",
    label: "Pediatric CPR & First Aid",
    description: "Current pediatric CPR & first aid certification (within validity window).",
    required: { CCLC: true, FCCLH: true },
    group: "Training",
  },
  {
    code: "CREDENTIALS",
    label: "Education credentials",
    description: "Degree(s) and credential documentation for Director / Provider.",
    required: { CCLC: true, FCCLH: false },
    group: "Training",
  },
  {
    code: "EMPLOYMENT_HISTORY",
    label: "10-year employment history",
    description: "Documented employment history for Director / Provider.",
    required: { CCLC: true, FCCLH: true },
    group: "Background",
  },
  {
    code: "BACKGROUND_CHECK",
    label: "Comprehensive background check determination",
    description: "Satisfactory CRC determination letter for the Director / Provider (and household members 17+ for FCCLH).",
    required: { CCLC: true, FCCLH: true },
    group: "Background",
  },
  {
    code: "FLOOR_PLAN",
    label: "Floor plan",
    description: "Detailed, readable floor plan showing rooms and ages served.",
    required: { CCLC: true, FCCLH: false },
    group: "Facility",
  },
  {
    code: "SITE_PLAN",
    label: "Site plan",
    description: "Site plan showing buildings, playgrounds, and surrounding property.",
    required: { CCLC: true, FCCLH: false },
    group: "Facility",
  },
  {
    code: "OPERATIONAL_PLAN",
    label: "Operational plan",
    description: "Day-to-day operations: schedule, supervision plan, emergency plan, transportation plan.",
    required: { CCLC: true, FCCLH: true },
    group: "Facility",
  },
  {
    code: "ZONING_LETTER",
    label: "Zoning approval",
    description: "Letter from local zoning office approving child care use, OR letter stating no zoning regulations apply.",
    required: { CCLC: true, FCCLH: true },
    group: "External",
  },
  {
    code: "FIRE_CO",
    label: "Fire Certificate of Occupancy",
    description: "Final Certificate of Occupancy from the fire authority with jurisdiction.",
    required: { CCLC: true, FCCLH: false },
    group: "External",
  },
  {
    code: "BUILDING_CO",
    label: "Building Certificate of Occupancy",
    description: "Final building Certificate of Occupancy, or letter stating no inspection is required.",
    required: { CCLC: true, FCCLH: false },
    group: "External",
  },
  {
    code: "HEALTH_DEPT_LETTER",
    label: "Health department water/sewage letter",
    description: "Confirmation of public water/sewage OR health department letter approving private well + septic at proposed capacity.",
    required: { CCLC: true, FCCLH: true },
    group: "External",
  },
];

export function requiredDocs(licenseType: LicenseType): DocKind[] {
  return DOCUMENT_KINDS.filter((d) => d.required[licenseType]);
}

export function findDoc(code: string): DocKind | undefined {
  return DOCUMENT_KINDS.find((d) => d.code === code);
}

export const DOC_GROUPS = ["Identity", "Training", "Background", "Facility", "External"] as const;
