import { format, formatDistanceToNow } from "date-fns";
import {
  CONFIG_DEFAULTS,
  LICENCE_TYPE_CODE,
  normaliseLicenceType,
  type LicenceType,
} from "./guyana";

// Pure formatting helpers (no Prisma): safe in client components.

/** 16 Dec 2026 */
export function fmtDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  return format(new Date(d), "dd MMM yyyy");
}

/** 16 Dec 2026, 10:30 */
export function fmtDateTime(d: Date | string | null | undefined): string {
  if (!d) return "—";
  return format(new Date(d), "dd MMM yyyy, HH:mm");
}

export function fmtRelative(d: Date | string | null | undefined): string {
  if (!d) return "—";
  return formatDistanceToNow(new Date(d), { addSuffix: true });
}

/** Guyana dollars: G$50,000 (cents only when present). */
export function fmtMoney(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return "—";
  const hasCents = Math.round(n * 100) % 100 !== 0;
  const body = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(Math.abs(n));
  return `${n < 0 ? "-" : ""}G$${body}`;
}

/**
 * Annual licence fee in GYD by licence type (ILLUSTRATIVE amounts — the
 * fee is not published). Mirrors the FEE rows in StateConfig; server code
 * that charges a fee should use getLicenceFee() in src/lib/config.ts.
 * `capacity` is kept for call-site compatibility; fees are flat per type.
 */
export function calcLicenseFee(licenseType: LicenceType | string, _capacity?: number): number {
  const t = normaliseLicenceType(licenseType) ?? "DAY_CARE";
  return CONFIG_DEFAULTS.FEE[`LICENCE_FEE_${t}`];
}

/**
 * Format a CPA licence number: CPA-DC-R4-000123.
 * The sequence comes from the LicenceSequence table (src/lib/licensing.ts),
 * never from random digits.
 */
export function formatLicenceNumber(licenseType: LicenceType | string, regionId: string, sequence: number): string {
  const t = normaliseLicenceType(licenseType);
  if (!t) throw new Error(`Unknown licence type: ${licenseType}`);
  if (!/^R(10|[1-9])$/.test(regionId)) throw new Error(`Unknown region: ${regionId}`);
  if (!Number.isInteger(sequence) || sequence < 1 || sequence > 999999) {
    throw new Error(`Licence sequence out of range: ${sequence}`);
  }
  return `CPA-${LICENCE_TYPE_CODE[t]}-${regionId}-${String(sequence).padStart(6, "0")}`;
}
