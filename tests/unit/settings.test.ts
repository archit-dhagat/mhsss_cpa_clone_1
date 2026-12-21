import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ prisma: {} }));

import { CONFIG_DEFAULTS, RATIO_DEFAULTS } from "@/lib/guyana";
import { DEFAULT_SERVICE_VALUES, getService } from "@/lib/services";
import { readSettingValue } from "@/lib/settings";
import {
  SETTING_DEFS,
  SettingChangeSchema,
  checkSettingChange,
  findSettingDef,
  fmtSettingValue,
  ratioChildren,
  storedSettingText,
} from "@/lib/settings-defs";

describe("setting definitions", () => {
  it("have unique ids and defaults inside their own bounds", () => {
    const ids = SETTING_DEFS.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const d of SETTING_DEFS) {
      expect(d.defaultValue, d.id).toBeGreaterThanOrEqual(d.min);
      expect(d.defaultValue, d.id).toBeLessThanOrEqual(d.max);
    }
  });

  it("cover every stored number default and both ratio fields", () => {
    for (const domain of ["FEE", "LICENCE", "PENALTY", "SPACE", "SUBSIDY"] as const) {
      for (const [key, value] of Object.entries(CONFIG_DEFAULTS[domain])) {
        expect(findSettingDef(`${domain}.${key}`)?.defaultValue, `${domain}.${key}`).toBe(value);
      }
    }
    for (const k of Object.keys(RATIO_DEFAULTS) as (keyof typeof RATIO_DEFAULTS)[]) {
      expect(findSettingDef(`RATIO.${k}.ratio`)?.defaultValue).toBe(Number(RATIO_DEFAULTS[k].ratio.split(":")[1]));
      expect(findSettingDef(`RATIO.${k}.maxGroup`)?.defaultValue).toBe(RATIO_DEFAULTS[k].maxGroup);
    }
  });
});

describe("checkSettingChange", () => {
  const base = { id: "FEE.LICENCE_FEE_DAY_CARE", value: 18000, reason: "Fee review" };

  it("accepts a whole number inside the bounds", () => {
    expect(checkSettingChange(base).ok).toBe(true);
    expect(checkSettingChange({ ...base, value: 0 }).ok).toBe(true);
  });

  it("refuses an unknown setting, a fraction, a negative and an out-of-range value", () => {
    expect(checkSettingChange({ ...base, id: "FEE.NOPE" })).toEqual({ ok: false, error: "Unknown setting." });
    expect(checkSettingChange({ ...base, value: 1.5 }).ok).toBe(false);
    expect(checkSettingChange({ ...base, value: -1 }).ok).toBe(false);
    expect(checkSettingChange({ ...base, value: 1_000_001 }).ok).toBe(false);
    expect(checkSettingChange({ ...base, id: "LICENCE.VALIDITY_MONTHS", value: 0 }).ok).toBe(false);
    expect(checkSettingChange({ ...base, id: "RATIO.UNDER_1.ratio", value: 31 }).ok).toBe(false);
  });

  it("needs a reason of at least five characters", () => {
    expect(SettingChangeSchema.safeParse({ ...base, reason: "  ok  " }).success).toBe(false);
    expect(SettingChangeSchema.safeParse({ ...base, reason: undefined }).success).toBe(false);
    expect(SettingChangeSchema.safeParse(base).success).toBe(true);
  });
});

describe("readSettingValue", () => {
  const fee = findSettingDef("FEE.LICENCE_FEE_DAY_CARE")!;
  const ratio = findSettingDef("RATIO.UNDER_1.ratio")!;
  const group = findSettingDef("RATIO.UNDER_1.maxGroup")!;

  it("reads stored numbers and falls back on missing or unreadable values", () => {
    expect(readSettingValue(fee, 18000)).toBe(18000);
    expect(readSettingValue(fee, undefined)).toBe(fee.defaultValue);
    expect(readSettingValue(fee, "abc")).toBe(fee.defaultValue);
  });

  it("reads the two ratio fields from one stored object", () => {
    const stored = { ratio: "1:6", maxGroup: 10, toConfirm: true };
    expect(readSettingValue(ratio, stored)).toBe(6);
    expect(readSettingValue(group, stored)).toBe(10);
    expect(readSettingValue(ratio, { ratio: "six" })).toBe(ratio.defaultValue);
    expect(ratioChildren(" 1 : 12 ", 0)).toBe(12);
  });

  it("stores a ratio change without losing the other field, and records confirmation", () => {
    const stored = { ratio: "1:4", maxGroup: 12, toConfirm: true };
    expect(JSON.parse(storedSettingText(ratio, 5, stored, false))).toEqual({ ratio: "1:5", maxGroup: 12, toConfirm: true });
    expect(JSON.parse(storedSettingText(ratio, 4, stored, true))).toEqual({ ratio: "1:4", maxGroup: 12, toConfirm: false });
    expect(JSON.parse(storedSettingText(group, 10, stored, false))).toEqual({ ratio: "1:4", maxGroup: 10, toConfirm: true });
    expect(JSON.parse(storedSettingText(group, 10, undefined, false))).toEqual({ ...RATIO_DEFAULTS.UNDER_1, maxGroup: 10 });
    expect(storedSettingText(fee, 18000, 15000, false)).toBe("18000");
  });

  it("formats values in their unit", () => {
    expect(fmtSettingValue(ratio, 4)).toBe("1 adult : 4 children");
    expect(fmtSettingValue(findSettingDef("LICENCE.VALIDITY_MONTHS")!, 1)).toBe("1 month");
  });
});

describe("service page values", () => {
  it("shows the validity, provisional maximum and ratios it is given", () => {
    const v = {
      ...DEFAULT_SERVICE_VALUES,
      validityMonths: 18,
      provisionalMonths: 4,
      ratios: { ...DEFAULT_SERVICE_VALUES.ratios, UNDER_1: { children: 3, maxGroup: 9 } },
    };
    const text = JSON.stringify(getService("day-care-licence", v));
    expect(text).toContain("18 months");
    expect(text).toContain("Up to 4 months");
    expect(text).toContain('"1:3","9"');
    expect(text).not.toContain("12 months");
  });
});

describe("pages read settings live", () => {
  it("no page or route under src/app imports CONFIG_DEFAULTS or RATIO_DEFAULTS", () => {
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const p = join(dir, name);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(ts|tsx)$/.test(name) && /import\s*\{[^}]*\b(CONFIG_DEFAULTS|RATIO_DEFAULTS)\b[^}]*\}\s*from/.test(readFileSync(p, "utf8")))
          offenders.push(p);
      }
    };
    walk(join(process.cwd(), "src", "app"));
    expect(offenders).toEqual([]);
  });
});
