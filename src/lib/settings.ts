// Server-only: imports Prisma. Do not import from client components.
//
// One read of every national setting (fees, licensing rules, subsidy), with
// the defaults from src/lib/guyana.ts as the fallback. The administrator
// changes them through PUT /api/admin/settings.

import { prisma } from "./db";
import { LICENCE_TYPES, type LicenceType } from "./guyana";
import {
  CONFIRMED_DOMAIN,
  RATIO_KEYS,
  SETTING_DEFS,
  ratioChildren,
  type RatioKey,
  type SettingDef,
} from "./settings-defs";

export interface SettingState {
  def: SettingDef;
  value: number;
  illustrative: boolean;
  lastChange: { at: Date; by: string | null; reason: string | null } | null;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/** The stored value of one setting, or its default when missing or unreadable. */
export function readSettingValue(def: SettingDef, stored: unknown): number {
  if (stored === undefined || stored === null) return def.defaultValue;
  if (def.domain === "RATIO") {
    const o = (typeof stored === "object" ? stored : {}) as { ratio?: unknown; maxGroup?: unknown };
    if (def.field === "ratio") return ratioChildren(o.ratio, def.defaultValue);
    const n = Number(o.maxGroup);
    return Number.isInteger(n) && n > 0 ? n : def.defaultValue;
  }
  const n = Number(stored);
  return Number.isFinite(n) ? n : def.defaultValue;
}

/** Every setting with its live value, Illustrative state and last audited change. */
export async function getSettings(): Promise<Map<string, SettingState>> {
  const domains = Array.from(new Set(SETTING_DEFS.map((d) => d.domain)));
  const [rows, changes] = await Promise.all([
    prisma.stateConfig.findMany({ where: { domain: { in: [...domains, CONFIRMED_DOMAIN] } } }),
    prisma.auditLog.findMany({
      where: { resourceType: "Setting", action: "WRITE", outcome: "SUCCESS" },
      orderBy: { occurredAt: "desc" },
      take: 500,
      select: { resourceId: true, occurredAt: true, actorEmail: true, contextJson: true },
    }),
  ]);
  const stored = new Map(rows.map((r) => [`${r.domain}.${r.key}`, parseJson(r.value)] as const));

  const last = new Map<string, SettingState["lastChange"]>();
  for (const c of changes) {
    if (!c.resourceId || last.has(c.resourceId)) continue;
    const ctx = c.contextJson ? (parseJson(c.contextJson) as { reason?: unknown }) : null;
    last.set(c.resourceId, {
      at: c.occurredAt,
      by: c.actorEmail,
      reason: typeof ctx?.reason === "string" ? ctx.reason : null,
    });
  }

  const out = new Map<string, SettingState>();
  for (const def of SETTING_DEFS) {
    const confirmed = stored.get(`${CONFIRMED_DOMAIN}.${def.id}`) === true;
    out.set(def.id, {
      def,
      value: readSettingValue(def, stored.get(`${def.domain}.${def.key}`)),
      illustrative: def.illustrativeByDefault && !confirmed,
      lastChange: last.get(def.id) ?? null,
    });
  }
  return out;
}

/** Live value of one setting from a getSettings() map. */
export function settingValue(settings: Map<string, SettingState>, id: string): number {
  const s = settings.get(id);
  if (!s) throw new Error(`Unknown setting ${id}`);
  return s.value;
}

export interface LiveServiceValues {
  subsidyPerChild: number;
  subsidyMonths: number;
  licenceFees: Record<LicenceType, number>;
  validityMonths: number;
  provisionalMonths: number;
  ratios: Record<RatioKey, { children: number; maxGroup: number }>;
}

/** The values the public service pages show, read live. */
export async function getServiceValues(): Promise<LiveServiceValues> {
  const s = await getSettings();
  const v = (id: string) => settingValue(s, id);
  return {
    subsidyPerChild: v("SUBSIDY.AMOUNT_PER_CHILD_GYD"),
    subsidyMonths: v("SUBSIDY.PERIOD_MONTHS"),
    licenceFees: Object.fromEntries(LICENCE_TYPES.map((t) => [t, v(`FEE.LICENCE_FEE_${t}`)])) as Record<LicenceType, number>,
    validityMonths: v("LICENCE.VALIDITY_MONTHS"),
    provisionalMonths: v("LICENCE.PROVISIONAL_MAX_MONTHS"),
    ratios: Object.fromEntries(
      RATIO_KEYS.map((k) => [k, { children: v(`RATIO.${k}.ratio`), maxGroup: v(`RATIO.${k}.maxGroup`) }])
    ) as Record<RatioKey, { children: number; maxGroup: number }>,
  };
}
