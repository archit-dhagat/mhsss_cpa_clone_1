// Client-safe: the national settings the administrator can change, with
// their bounds and display. Stored in StateConfig (tenant GY); read on the
// server through src/lib/settings.ts. Bounds are input limits only, not
// official rules.

import { z } from "zod";
import { CONFIG_DEFAULTS, LICENCE_TYPES, LICENCE_TYPE_LABEL, RATIO_DEFAULTS, type LicenceType } from "./guyana";
import { fmtMoney } from "./format";

export type SettingDomain = "FEE" | "LICENCE" | "PENALTY" | "SPACE" | "SUBSIDY" | "RATIO";
export type SettingPage = "fees" | "rules" | "subsidy";
export type SettingUnit = "gyd" | "months" | "sqft" | "children";
export type RatioKey = keyof typeof RATIO_DEFAULTS;
export type RatioField = "ratio" | "maxGroup";

/** StateConfig domain that records "Confirmed by the CPA" per setting id. */
export const CONFIRMED_DOMAIN = "CONFIRMED";

export interface SettingDef {
  /** "FEE.LICENCE_FEE_DAY_CARE" or, for ratio rows, "RATIO.UNDER_1.ratio". */
  id: string;
  domain: SettingDomain;
  key: string;
  /** RATIO rows hold { ratio: "1:n", maxGroup, toConfirm } in one value. */
  field?: RatioField;
  page: SettingPage;
  section: string;
  label: string;
  unit: SettingUnit;
  min: number;
  max: number;
  defaultValue: number;
  /** Shown as Illustrative until the administrator ticks "Confirmed by the CPA". */
  illustrativeByDefault: boolean;
  /** What a change affects, in plain words (shown in the edit dialog). */
  effect: string;
}

const EFFECT = {
  fee: "Applies to applications submitted from now. Submitted applications and paid fees keep their amount.",
  licence: "Applies to licences issued from now. Issued licences keep their expiry date.",
  subsidy: "Applies to awards decided from now. Decided awards keep their amount and period.",
  ratio: "Shown on the day care licence service page. No records change.",
  reference: "Reference value for officers and inspectors. No records change.",
} as const;

export const RATIO_LABEL: Record<RatioKey, string> = {
  UNDER_1: "Under 1 year",
  AGE_1: "1 to 2 years",
  AGE_2: "2 to 3 years",
  AGE_3_5: "3 to 5 years",
};

const SPACE_LABEL: Record<keyof typeof CONFIG_DEFAULTS.SPACE, string> = {
  INDOOR_SQFT: "Indoor space per child",
  INFANT_SQFT: "Indoor space per infant",
  OUTDOOR_SQFT: "Outdoor space per child",
};

export const RATIO_KEYS = Object.keys(RATIO_DEFAULTS) as RatioKey[];

/** "1:4" → 4. Falls back when the text is not "1:n". */
export function ratioChildren(ratio: unknown, fallback: number): number {
  const m = typeof ratio === "string" ? /^\s*1\s*:\s*(\d{1,3})\s*$/.exec(ratio) : null;
  return m ? Number(m[1]) : fallback;
}

export const SETTING_DEFS: SettingDef[] = [
  ...LICENCE_TYPES.map(
    (t: LicenceType): SettingDef => ({
      id: `FEE.LICENCE_FEE_${t}`,
      domain: "FEE",
      key: `LICENCE_FEE_${t}`,
      page: "fees",
      section: "Annual licence fee",
      label: LICENCE_TYPE_LABEL[t],
      unit: "gyd",
      min: 0,
      max: 1_000_000,
      defaultValue: CONFIG_DEFAULTS.FEE[`LICENCE_FEE_${t}`],
      illustrativeByDefault: true,
      effect: EFFECT.fee,
    })
  ),
  ...RATIO_KEYS.map(
    (k): SettingDef => ({
      id: `RATIO.${k}.ratio`,
      domain: "RATIO",
      key: k,
      field: "ratio",
      page: "rules",
      section: "Staff to child ratio",
      label: RATIO_LABEL[k],
      unit: "children",
      min: 1,
      max: 30,
      defaultValue: ratioChildren(RATIO_DEFAULTS[k].ratio, 1),
      illustrativeByDefault: RATIO_DEFAULTS[k].toConfirm,
      effect: EFFECT.ratio,
    })
  ),
  ...RATIO_KEYS.map(
    (k): SettingDef => ({
      id: `RATIO.${k}.maxGroup`,
      domain: "RATIO",
      key: k,
      field: "maxGroup",
      page: "rules",
      section: "Maximum group size",
      label: RATIO_LABEL[k],
      unit: "children",
      min: 1,
      max: 60,
      defaultValue: RATIO_DEFAULTS[k].maxGroup,
      illustrativeByDefault: false,
      effect: EFFECT.ratio,
    })
  ),
  ...(Object.keys(SPACE_LABEL) as (keyof typeof SPACE_LABEL)[]).map(
    (k): SettingDef => ({
      id: `SPACE.${k}`,
      domain: "SPACE",
      key: k,
      page: "rules",
      section: "Space",
      label: SPACE_LABEL[k],
      unit: "sqft",
      min: 1,
      max: 200,
      defaultValue: CONFIG_DEFAULTS.SPACE[k],
      illustrativeByDefault: false,
      effect: EFFECT.reference,
    })
  ),
  {
    id: "LICENCE.VALIDITY_MONTHS",
    domain: "LICENCE",
    key: "VALIDITY_MONTHS",
    page: "rules",
    section: "Licence and penalty",
    label: "Full licence valid for",
    unit: "months",
    min: 1,
    max: 60,
    defaultValue: CONFIG_DEFAULTS.LICENCE.VALIDITY_MONTHS,
    illustrativeByDefault: false,
    effect: EFFECT.licence,
  },
  {
    id: "LICENCE.PROVISIONAL_MAX_MONTHS",
    domain: "LICENCE",
    key: "PROVISIONAL_MAX_MONTHS",
    page: "rules",
    section: "Licence and penalty",
    label: "Provisional licence, up to",
    unit: "months",
    min: 1,
    max: 12,
    defaultValue: CONFIG_DEFAULTS.LICENCE.PROVISIONAL_MAX_MONTHS,
    illustrativeByDefault: false,
    effect: EFFECT.licence,
  },
  {
    id: "PENALTY.NONCOMPLIANCE_FINE_GYD",
    domain: "PENALTY",
    key: "NONCOMPLIANCE_FINE_GYD",
    page: "rules",
    section: "Licence and penalty",
    label: "Fine for non-compliance",
    unit: "gyd",
    min: 0,
    max: 10_000_000,
    defaultValue: CONFIG_DEFAULTS.PENALTY.NONCOMPLIANCE_FINE_GYD,
    illustrativeByDefault: false,
    effect: EFFECT.reference,
  },
  {
    id: "SUBSIDY.AMOUNT_PER_CHILD_GYD",
    domain: "SUBSIDY",
    key: "AMOUNT_PER_CHILD_GYD",
    page: "subsidy",
    section: "Childcare subsidy",
    label: "Amount per child, per period",
    unit: "gyd",
    min: 0,
    max: 1_000_000,
    defaultValue: CONFIG_DEFAULTS.SUBSIDY.AMOUNT_PER_CHILD_GYD,
    illustrativeByDefault: false,
    effect: EFFECT.subsidy,
  },
  {
    id: "SUBSIDY.PERIOD_MONTHS",
    domain: "SUBSIDY",
    key: "PERIOD_MONTHS",
    page: "subsidy",
    section: "Childcare subsidy",
    label: "Award period",
    unit: "months",
    min: 1,
    max: 12,
    defaultValue: CONFIG_DEFAULTS.SUBSIDY.PERIOD_MONTHS,
    illustrativeByDefault: false,
    effect: EFFECT.subsidy,
  },
];

const BY_ID = new Map(SETTING_DEFS.map((d) => [d.id, d] as const));

export function findSettingDef(id: string): SettingDef | undefined {
  return BY_ID.get(id);
}

/** Whole numbers only, inside the setting's bounds. */
export function settingValueSchema(def: SettingDef) {
  return z.number().int().min(def.min).max(def.max);
}

/** Body of PUT /api/admin/settings. */
export const SettingChangeSchema = z.object({
  id: z.string().min(1).max(64),
  value: z.number(),
  reason: z.string().trim().min(5).max(500),
  confirmed: z.boolean().optional(),
});
export type SettingChange = z.infer<typeof SettingChangeSchema>;

/** Validate a change against its definition. Returns the definition or a message. */
export function checkSettingChange(body: SettingChange): { ok: true; def: SettingDef } | { ok: false; error: string } {
  const def = findSettingDef(body.id);
  if (!def) return { ok: false, error: "Unknown setting." };
  if (!settingValueSchema(def).safeParse(body.value).success) {
    return { ok: false, error: `Enter a whole number from ${fmtSetting(def, def.min)} to ${fmtSetting(def, def.max)}.` };
  }
  return { ok: true, def };
}

/** Display a value in the setting's unit: "G$15,000", "12 months", "25 sq ft", "4 children". */
export function fmtSetting(def: Pick<SettingDef, "unit">, n: number): string {
  switch (def.unit) {
    case "gyd":
      return fmtMoney(n);
    case "months":
      return `${n} ${n === 1 ? "month" : "months"}`;
    case "sqft":
      return `${n} sq ft`;
    case "children":
      return `${n} ${n === 1 ? "child" : "children"}`;
  }
}

/** Value text for the staff-to-child ratio rows: "1 adult : 4 children". */
export function fmtSettingValue(def: SettingDef, n: number): string {
  return def.field === "ratio" ? `1 adult : ${fmtSetting(def, n)}` : fmtSetting(def, n);
}

/** The new stored text for a setting row. RATIO rows keep their other field. */
export function storedSettingText(def: SettingDef, value: number, current: unknown, confirmed: boolean): string {
  if (def.domain !== "RATIO") return JSON.stringify(value);
  const base = RATIO_DEFAULTS[def.key as RatioKey];
  const obj = { ...base, ...((current && typeof current === "object" ? current : {}) as object) } as {
    ratio: string;
    maxGroup: number;
    toConfirm: boolean;
  };
  if (def.field === "ratio") {
    obj.ratio = `1:${value}`;
    if (def.illustrativeByDefault) obj.toConfirm = !confirmed;
  } else {
    obj.maxGroup = value;
  }
  return JSON.stringify(obj);
}
