// Guyana reference data: regions, licence types and the CPA config
// defaults. Pure constants (no Prisma) so client components can import it.
// Server code reads live values from StateConfig via src/lib/config.ts,
// falling back to CONFIG_DEFAULTS below.

export interface RegionInfo {
  id: string; // "R1" … "R10"
  number: number;
  name: string;
  capital: string;
}

export const REGIONS: RegionInfo[] = [
  { id: "R1", number: 1, name: "Barima-Waini", capital: "Mabaruma" },
  { id: "R2", number: 2, name: "Pomeroon-Supenaam", capital: "Anna Regina" },
  { id: "R3", number: 3, name: "Essequibo Islands-West Demerara", capital: "Vreed-en-Hoop" },
  { id: "R4", number: 4, name: "Demerara-Mahaica", capital: "Georgetown" },
  { id: "R5", number: 5, name: "Mahaica-Berbice", capital: "Fort Wellington" },
  { id: "R6", number: 6, name: "East Berbice-Corentyne", capital: "New Amsterdam" },
  { id: "R7", number: 7, name: "Cuyuni-Mazaruni", capital: "Bartica" },
  { id: "R8", number: 8, name: "Potaro-Siparuni", capital: "Mahdia" },
  { id: "R9", number: 9, name: "Upper Takutu-Upper Essequibo", capital: "Lethem" },
  { id: "R10", number: 10, name: "Upper Demerara-Berbice", capital: "Linden" },
];

export function findRegion(idOrNumber: string | number | null | undefined): RegionInfo | undefined {
  if (idOrNumber == null) return undefined;
  if (typeof idOrNumber === "number") return REGIONS.find((r) => r.number === idOrNumber);
  return REGIONS.find((r) => r.id === idOrNumber);
}

/** "Region 4 · Demerara-Mahaica" */
export function regionLabel(id: string | null | undefined): string {
  const r = findRegion(id ?? undefined);
  return r ? `Region ${r.number} · ${r.name}` : "—";
}

/**
 * Best-effort region lookup from free text ("Region 4", "4", "R4",
 * "Demerara-Mahaica"). Used when a form only has a county/region text box.
 */
export function parseRegion(text: string | null | undefined): RegionInfo | undefined {
  if (!text) return undefined;
  const t = text.trim().toLowerCase();
  if (!t) return undefined;
  const m = t.match(/^(?:region\s*|r)?(\d{1,2})$/);
  if (m) return findRegion(Number(m[1]));
  return REGIONS.find((r) => r.name.toLowerCase() === t || r.capital.toLowerCase() === t);
}

// ─────────────── Licence types ───────────────

export type LicenceType = "DAY_CARE" | "NIGHT_CARE" | "HOME_BASED";

export const LICENCE_TYPES: LicenceType[] = ["DAY_CARE", "NIGHT_CARE", "HOME_BASED"];

export const LICENCE_TYPE_LABEL: Record<LicenceType, string> = {
  DAY_CARE: "Day care centre",
  NIGHT_CARE: "Night care centre",
  HOME_BASED: "Home-based care",
};

export const LICENCE_TYPE_CODE: Record<LicenceType, "DC" | "NC" | "HB"> = {
  DAY_CARE: "DC",
  NIGHT_CARE: "NC",
  HOME_BASED: "HB",
};

export function isLicenceType(v: unknown): v is LicenceType {
  return typeof v === "string" && (LICENCE_TYPES as string[]).includes(v);
}

/** Map legacy Georgia codes still sent by older forms. */
export function normaliseLicenceType(v: string | null | undefined): LicenceType | undefined {
  if (!v) return undefined;
  if (isLicenceType(v)) return v;
  if (v === "CCLC") return "DAY_CARE";
  if (v === "FCCLH") return "HOME_BASED";
  return undefined;
}

export function licenceTypeLabel(v: string | null | undefined): string {
  return (v && LICENCE_TYPE_LABEL[v as LicenceType]) || v || "—";
}

// ─────────────── Config defaults (CPA) ───────────────
// Domains/keys mirror the StateConfig rows seeded in prisma/seed.ts.
// Values marked ILLUSTRATIVE / TO CONFIRM are placeholders, not law.

export const CONFIG_DEFAULTS = {
  LICENCE: {
    VALIDITY_MONTHS: 12,
    PROVISIONAL_MAX_MONTHS: 3,
  },
  PENALTY: {
    NONCOMPLIANCE_FINE_GYD: 50000,
  },
  SPACE: {
    INDOOR_SQFT: 25,
    INFANT_SQFT: 40,
    OUTDOOR_SQFT: 40,
  },
  SUBSIDY: {
    AMOUNT_PER_CHILD_GYD: 50000,
    PERIOD_MONTHS: 3,
  },
  // ILLUSTRATIVE — the licence fee amount is not published.
  FEE: {
    LICENCE_FEE_DAY_CARE: 15000,
    LICENCE_FEE_NIGHT_CARE: 15000,
    LICENCE_FEE_HOME_BASED: 5000,
  },
} as const;

// Max group size from Reg. 18: 12 for under-2s, 26 for over-2s.
// Ratio values are PLACEHOLDERS (TO CONFIRM against Regulation 18).
export const RATIO_DEFAULTS: Record<
  "UNDER_1" | "AGE_1" | "AGE_2" | "AGE_3_5",
  { ratio: string; maxGroup: number; toConfirm: boolean }
> = {
  UNDER_1: { ratio: "1:4", maxGroup: 12, toConfirm: true },
  AGE_1: { ratio: "1:5", maxGroup: 12, toConfirm: true },
  AGE_2: { ratio: "1:8", maxGroup: 26, toConfirm: true },
  AGE_3_5: { ratio: "1:12", maxGroup: 26, toConfirm: true },
};
