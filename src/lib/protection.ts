// Child protection (view-only in the demo): labels for the seeded cases.
// ILLUSTRATIVE: categories, sources and statuses are placeholders based on
// the demo brief's flow (report → intake → investigate → outcome). All
// seeded cases are fictional.
import type { Tone } from "./adoption-statuses";

export const PROTECTION_STATUSES = [
  { value: "INTAKE", label: "Intake", tone: "info" },
  { value: "INVESTIGATING", label: "Investigating", tone: "warn" },
  { value: "SUPPORT", label: "Support at home", tone: "success" },
  { value: "FOSTER", label: "Foster placement", tone: "brand" },
  { value: "CHILDRENS_HOME", label: "Children's home", tone: "brand" },
  { value: "CLOSED", label: "Closed", tone: "neutral" },
] as const satisfies readonly { value: string; label: string; tone: Tone }[];

export const PROTECTION_CATEGORIES = [
  { value: "NEGLECT", label: "Neglect" },
  { value: "PHYSICAL", label: "Physical harm" },
  { value: "EMOTIONAL", label: "Emotional harm" },
  { value: "ABANDONMENT", label: "Abandonment" },
  { value: "OTHER", label: "Other concern" },
] as const;

export const PROTECTION_SOURCES = [
  { value: "HOTLINE", label: "Hotline" },
  { value: "POLICE", label: "Police" },
  { value: "SCHOOL", label: "School" },
  { value: "HEALTH", label: "Health worker" },
  { value: "COMMUNITY", label: "Community member" },
] as const;

export const RISK_LEVELS = [
  { value: "LOW", label: "Low", tone: "neutral" },
  { value: "MEDIUM", label: "Medium", tone: "warn" },
  { value: "HIGH", label: "High", tone: "danger" },
] as const satisfies readonly { value: string; label: string; tone: Tone }[];

const map = <T extends { value: string; label: string }>(list: readonly T[]) =>
  Object.fromEntries(list.map((o) => [o.value, o])) as Record<string, T>;

export const PROTECTION_STATUS = map(PROTECTION_STATUSES);
export const PROTECTION_CATEGORY = map(PROTECTION_CATEGORIES);
export const PROTECTION_SOURCE = map(PROTECTION_SOURCES);
export const RISK_LEVEL = map(RISK_LEVELS);
