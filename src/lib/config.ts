// Server-only: imports Prisma. Do not import from client components.
import { prisma } from "./db";
import { CONFIG_DEFAULTS, normaliseLicenceType, type LicenceType } from "./guyana";

// Live config from StateConfig (tenant GY), falling back to the defaults
// in src/lib/guyana.ts when a row is missing or not numeric.

type Domain = keyof typeof CONFIG_DEFAULTS;

export async function getConfigNumber<D extends Domain>(
  domain: D,
  key: keyof (typeof CONFIG_DEFAULTS)[D] & string
): Promise<number> {
  const fallback = Number((CONFIG_DEFAULTS[domain] as Record<string, number>)[key]);
  const row = await prisma.stateConfig.findFirst({ where: { domain, key } });
  if (!row) return fallback;
  const n = Number(JSON.parse(row.value));
  return Number.isFinite(n) ? n : fallback;
}

/** Annual licence fee in GYD (ILLUSTRATIVE amounts, editable in StateConfig). */
export async function getLicenceFee(licenseType: LicenceType | string): Promise<number> {
  const t = normaliseLicenceType(licenseType) ?? "DAY_CARE";
  return getConfigNumber("FEE", `LICENCE_FEE_${t}`);
}
