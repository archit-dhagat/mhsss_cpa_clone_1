// Canonical document kinds for a CPA licence application (Guyana).
// Names follow the Childcare and Development Services Act 2011, the 2016
// Regulations and CPA forms where known; items marked "to confirm" are
// placeholders until CPA confirms its checklist.

import type { LicenceType } from "./guyana";

/** Kept under the old name so existing components keep compiling. */
export type LicenseType = LicenceType;

export interface DocKind {
  code: string;
  /** What the document proves (shown as the field name). */
  label: string;
  /** The documents that are accepted for it (shown in the "i" tip as "Accepted: …"). */
  accepted: string;
  required: Record<LicenceType, boolean>;
  group: "Identity" | "Training" | "Background" | "Facility" | "External";
}

const ALL = { DAY_CARE: true, NIGHT_CARE: true, HOME_BASED: true };
const CENTRES = { DAY_CARE: true, NIGHT_CARE: true, HOME_BASED: false };
const NONE = { DAY_CARE: false, NIGHT_CARE: false, HOME_BASED: false };

export const DOCUMENT_KINDS: DocKind[] = [
  {
    code: "PHOTO_ID",
    label: "Identity proof",
    // To confirm with the CPA: which ID documents are accepted.
    accepted: "National ID card or passport of the owner / operator",
    required: ALL,
    group: "Identity",
  },
  {
    code: "OWNERSHIP_PROOF",
    label: "Premises proof",
    accepted: "Transport, title or signed lease for the premises",
    required: ALL,
    group: "Identity",
  },
  {
    code: "BUSINESS_REGISTRATION",
    label: "Business registration proof",
    accepted: "Certificate of business name or incorporation, where the centre is a business",
    required: NONE,
    group: "Identity",
  },
  {
    code: "ECD_CERTIFICATION",
    label: "Early childhood qualification",
    accepted: "Early childhood development (ECD) qualification: TVET, Associate degree or B.Ed.",
    required: ALL,
    group: "Training",
  },
  {
    code: "FOOD_HANDLER_CERT",
    label: "Food safety training",
    accepted: "Current food handler's certificate for staff preparing food",
    required: ALL,
    group: "Training",
  },
  {
    code: "CPR_FIRST_AID",
    label: "First aid training",
    // Keep only if the CPA requires it.
    accepted: "Current first aid and CPR certificate",
    required: NONE,
    group: "Training",
  },
  {
    code: "POLICE_CLEARANCE",
    label: "Background check",
    accepted: "Guyana Police Force police clearance for the owner and every staff member",
    required: ALL,
    group: "Background",
  },
  {
    code: "MEDICAL_CERT",
    label: "Medical fitness proof",
    accepted: "Medical certificate of fitness for the owner and caregivers",
    required: ALL,
    group: "Background",
  },
  {
    code: "FLOOR_PLAN",
    label: "Floor plan",
    accepted: "Floor plan showing rooms, indoor space per child and exits",
    required: CENTRES,
    group: "Facility",
  },
  {
    code: "OPERATIONAL_PLAN",
    label: "Operational plan",
    accepted: "Plan covering the daily programme, supervision, emergencies and evacuation",
    required: ALL,
    group: "Facility",
  },
  {
    code: "FIRE_CERT",
    label: "Fire safety approval",
    accepted: "Fire safety certificate issued after a Guyana Fire Service inspection",
    required: ALL,
    group: "External",
  },
  {
    code: "PUBLIC_HEALTH_CERT",
    label: "Public health approval",
    accepted: "Certificate from the Environmental Health / public health department",
    required: ALL,
    group: "External",
  },
  {
    code: "BUILDING_APPROVAL",
    label: "Building approval",
    accepted: "Building approval from the M&CC or the Neighbourhood Democratic Council",
    required: CENTRES,
    group: "External",
  },
];

export function requiredDocs(licenseType: LicenceType | string): DocKind[] {
  return DOCUMENT_KINDS.filter((d) => d.required[licenseType as LicenceType]);
}

export function findDoc(code: string): DocKind | undefined {
  return DOCUMENT_KINDS.find((d) => d.code === code);
}

export const DOC_GROUPS = ["Identity", "Training", "Background", "Facility", "External"] as const;

/** Adoption and foster care medicals (Form B): the purpose name and what is accepted. */
export const MEDICAL_FITNESS_LABEL = "Medical fitness proof";
export const MEDICAL_FITNESS_ACCEPTED = "Medical certificate (Form B) completed by a qualified medical practitioner";
