// Centralized reference data and computation helpers used across modules.
import { normaliseLicenceType, type LicenceType } from "./guyana";

export const STATE_MEDIAN_INCOME_85 = 5500; // monthly for HH of 4 (illustrative)
export const SMI_TABLE: Record<number, number> = {
  1: 2700,
  2: 3500,
  3: 4500,
  4: 5500,
  5: 6500,
  6: 7500,
};

export function smiCap(householdSize: number): number {
  if (householdSize <= 0) return SMI_TABLE[1];
  if (householdSize >= 6) return SMI_TABLE[6] + (householdSize - 6) * 1000;
  return SMI_TABLE[householdSize];
}

export function calcSmiPercent(monthlyIncome: number, householdSize: number): number {
  const cap = smiCap(householdSize);
  if (cap <= 0) return 0;
  return Math.round((monthlyIncome / cap) * 100);
}

export function familyFeeMonthly(monthlyIncome: number, householdSize: number): number {
  const smi = calcSmiPercent(monthlyIncome, householdSize);
  if (smi >= 85) return 0; // not eligible (no fee, no scholarship either)
  if (smi >= 70) return 240;
  if (smi >= 50) return 160;
  if (smi >= 30) return 80;
  return 0;
}

// Subsidy weekly rate matrix in GYD by age group and licence type.
// ILLUSTRATIVE placeholder until the Phase 5 subsidy rewrite (the 2024
// pilot pays a flat G$50,000 per child for 3 months — see CONFIG_DEFAULTS).
export const CAPS_BASE_WEEKLY: Record<string, Record<LicenceType, number>> = {
  INFANT:      { DAY_CARE: 4800, NIGHT_CARE: 4800, HOME_BASED: 4000 },
  TODDLER:     { DAY_CARE: 4400, NIGHT_CARE: 4400, HOME_BASED: 3700 },
  PRESCHOOL:   { DAY_CARE: 4000, NIGHT_CARE: 4000, HOME_BASED: 3400 },
  SCHOOL_AGE:  { DAY_CARE: 2600, NIGHT_CARE: 2600, HOME_BASED: 2200 },
};

// TODO(phase-5): temporary rule until the subsidy rewrite — a centre of
// excellence gets the old top-tier (3-star) uplift of 42%, everyone else 0.
export function centreOfExcellenceUpliftPct(centreOfExcellence: boolean | null | undefined): number {
  return centreOfExcellence ? 42 : 0;
}

export function calcWeeklyRate(
  ageGroup: string,
  licenseType: LicenceType | string,
  centreOfExcellence: boolean
): number {
  const t = normaliseLicenceType(licenseType) ?? "DAY_CARE";
  const base = CAPS_BASE_WEEKLY[ageGroup]?.[t] ?? 4000;
  const uplift = centreOfExcellenceUpliftPct(centreOfExcellence);
  return Math.round(base * (1 + uplift / 100));
}

// Indicator library — minimal sample for demo.
export interface IndicatorRule {
  code: string;
  chapter: string;
  description: string;
  severity: "A" | "B" | "C" | "D";
}

export const INDICATOR_LIBRARY: IndicatorRule[] = [
  { code: ".11(1)(a)", chapter: "Discipline", description: "Corporal punishment is prohibited", severity: "D" },
  { code: ".11(2)", chapter: "Discipline", description: "Forced naps or food restriction prohibited", severity: "C" },
  { code: ".14(1)", chapter: "First Aid & CPR", description: "Pediatric CPR certification within 45 days of hire", severity: "C" },
  { code: ".15(3)", chapter: "Food Service", description: "Food kept at proper temperatures (≥140°F hot, ≤40°F cold)", severity: "B" },
  { code: ".19(1)", chapter: "Capacity", description: "Minimum 35 sq ft / child usable indoor space", severity: "B" },
  { code: ".20(1)(a)", chapter: "Medications", description: "Parental authorization required (≤2 weeks)", severity: "B" },
  { code: ".21(1)(p)", chapter: "Operational Policies", description: "Written emergency plan posted and drilled", severity: "C" },
  { code: ".25(1)(a)", chapter: "Physical Plant", description: "Indoor temperature 65–85°F at all times", severity: "B" },
  { code: ".25(7)", chapter: "Physical Plant", description: "Electrical outlets covered when not in use", severity: "B" },
  { code: ".26(2)", chapter: "Playgrounds", description: "Resilient fall-zone surface under climbing equipment", severity: "B" },
  { code: ".27(1)", chapter: "Posted Notices", description: "License posted in visible location", severity: "A" },
  { code: ".29(1)", chapter: "Required Reporting", description: "Serious injury reported within 24 hours", severity: "C" },
  { code: ".30(2)(a)", chapter: "Safe Sleeping", description: "Infants placed on back; no soft items in crib", severity: "D" },
  { code: ".32(1)(a)", chapter: "Ratios", description: "Infant ratio 1:6, max group size 12", severity: "C" },
  { code: ".32(1)(b)", chapter: "Ratios", description: "1-yo ratio 1:8, max group size 16", severity: "C" },
  { code: ".32(1)(c)", chapter: "Ratios", description: "2-yo ratio 1:10, max group size 20", severity: "C" },
  { code: ".32(1)(d)", chapter: "Ratios", description: "3-yo ratio 1:15, max group size 30", severity: "C" },
  { code: ".33(1)", chapter: "Staff Training", description: "Initial center orientation within 30 days", severity: "B" },
  { code: ".33(5)", chapter: "Staff Training", description: "10 hours annual training (incl. 2 hr lang/literacy, 2 hr H&S)", severity: "B" },
  { code: ".36(2)(d)", chapter: "Transportation", description: "Two-person vehicle check after each route", severity: "C" },
];

export const PRIORITY_GROUP_LABEL: Record<string, string> = {
  CPS: "CPS — Court-ordered supervision",
  DFCS_CUSTODY: "DFCS custody",
  DV: "Domestic violence",
  DISABILITY: "Children with disabilities",
  TANF: "TANF participant",
  DISASTER: "Disaster-affected",
  HOMELESS: "Lacks fixed/regular housing",
  VLI: "Very low income (<150% FPL)",
  GRG: "Grandparents Raising Grandchildren",
  MINOR_PARENT: "Minor parent",
  STUDENT_PARENT: "Student parent (postsecondary)",
  NEED_TO_PROTECT: "Need to Protect (CPS pending)",
};

export const ADVERSE_ACTION_TYPES = [
  { code: "CITATION", label: "Citation", category: "PREVENTION" },
  { code: "FORMAL_NOTICE", label: "Formal notice letter", category: "PREVENTION" },
  { code: "OFFICE_CONFERENCE", label: "Office conference", category: "PREVENTION" },
  { code: "FINE", label: "Fine", category: "INTERMEDIATE" },
  { code: "RESTRICTED_LICENSE", label: "Restricted license", category: "INTERMEDIATE" },
  { code: "SHORT_SUSPENSION", label: "Short-term suspension (<1 wk)", category: "INTERMEDIATE" },
  { code: "LONG_SUSPENSION", label: "Long-term suspension", category: "CLOSURE" },
  { code: "REVOCATION", label: "License revocation", category: "CLOSURE" },
  { code: "EMERGENCY_CLOSURE", label: "Emergency closure", category: "CLOSURE" },
] as const;

// Disqualifying-crimes engine — minimal sample.
export interface CrimeRule {
  code: string;
  description: string;
  outcome: "LIFETIME" | "MITIGABLE";
}
export const DISQUALIFYING_CRIMES: CrimeRule[] = [
  { code: "MURDER", description: "Murder", outcome: "LIFETIME" },
  { code: "CHILD_ABUSE", description: "Child abuse / neglect", outcome: "LIFETIME" },
  { code: "RAPE", description: "Rape / sexual assault", outcome: "LIFETIME" },
  { code: "KIDNAPPING", description: "Kidnapping", outcome: "LIFETIME" },
  { code: "ARSON", description: "Arson", outcome: "LIFETIME" },
  { code: "PORN_MINOR", description: "Child pornography", outcome: "LIFETIME" },
  { code: "FELONY_OTHER", description: "Felony (mitigable)", outcome: "MITIGABLE" },
  { code: "BATTERY_MINOR", description: "Simple battery (minor victim)", outcome: "MITIGABLE" },
  { code: "DUI_CHILD", description: "DUI w/ child endangered", outcome: "MITIGABLE" },
];
