// Audit log filters, read from the URL. Pure: shared by the audit log page
// and GET /api/admin/audit/export, and unit tested.
import type { Prisma } from "@prisma/client";
import { ACTION_LABEL, OUTCOME } from "./audit-labels";

export const AUDIT_PAGE_SIZE = 50;
export const AUDIT_EXPORT_MAX = 10_000;

export const AUDIT_ROLES = ["ADMIN", "REGULATOR", "INSPECTOR", "APPLICANT", "PARENT"] as const;

export interface AuditFilter {
  q?: string;
  action?: string;
  record?: string;
  outcome?: string;
  role?: string;
  /** YYYY-MM-DD, whole days in server time. */
  from?: string;
  to?: string;
  page: number;
}

const RECORD = /^[A-Za-z]{1,64}$/;

type Params = URLSearchParams | Record<string, string | string[] | undefined>;

function get(p: Params, key: string): string | undefined {
  const v = p instanceof URLSearchParams ? p.get(key) ?? undefined : p[key];
  const s = Array.isArray(v) ? v[0] : v;
  const t = s?.trim();
  return t ? t : undefined;
}

/** A real calendar date written YYYY-MM-DD. */
export function isIsoDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/**
 * Read the filters. Unknown or malformed values are dropped and named in
 * `invalid`, so the page can ignore them and the export can refuse them.
 */
export function parseAuditFilter(p: Params): { filter: AuditFilter; invalid: string[] } {
  const invalid: string[] = [];
  const f: AuditFilter = { page: 1 };

  const q = get(p, "q");
  if (q !== undefined) {
    if (q.length <= 100) f.q = q;
    else invalid.push("q");
  }
  const action = get(p, "action");
  if (action !== undefined) {
    if (Object.prototype.hasOwnProperty.call(ACTION_LABEL, action)) f.action = action;
    else invalid.push("action");
  }
  const record = get(p, "record");
  if (record !== undefined) {
    if (RECORD.test(record)) f.record = record;
    else invalid.push("record");
  }
  const outcome = get(p, "outcome");
  if (outcome !== undefined) {
    if (Object.prototype.hasOwnProperty.call(OUTCOME, outcome)) f.outcome = outcome;
    else invalid.push("outcome");
  }
  const role = get(p, "role");
  if (role !== undefined) {
    if ((AUDIT_ROLES as readonly string[]).includes(role)) f.role = role;
    else invalid.push("role");
  }
  for (const key of ["from", "to"] as const) {
    const v = get(p, key);
    if (v === undefined) continue;
    if (isIsoDate(v)) f[key] = v;
    else invalid.push(key);
  }
  if (f.from && f.to && f.from > f.to) {
    invalid.push("to");
    delete f.to;
  }
  const page = get(p, "page");
  if (page !== undefined) {
    const n = Number(page);
    if (Number.isInteger(n) && n >= 1 && n <= 100_000) f.page = n;
    else invalid.push("page");
  }
  return { filter: f, invalid };
}

/** Prisma filter for the chosen values. Dates are whole days in server time. */
export function auditWhere(f: AuditFilter): Prisma.AuditLogWhereInput {
  const and: Prisma.AuditLogWhereInput[] = [];
  if (f.q) {
    and.push({
      OR: [
        { actorEmail: { contains: f.q, mode: "insensitive" } },
        { resourceId: { contains: f.q, mode: "insensitive" } },
      ],
    });
  }
  if (f.action) and.push({ action: f.action });
  if (f.record) and.push({ resourceType: f.record });
  if (f.outcome) and.push({ outcome: f.outcome });
  if (f.role) and.push({ actorRole: f.role });
  if (f.from) and.push({ occurredAt: { gte: new Date(`${f.from}T00:00:00`) } });
  if (f.to) {
    const end = new Date(`${f.to}T00:00:00`);
    end.setDate(end.getDate() + 1);
    and.push({ occurredAt: { lt: end } });
  }
  return and.length ? { AND: and } : {};
}

/** Query string for the filters, with the page when past the first. */
export function auditQuery(f: AuditFilter, page?: number): string {
  const sp = new URLSearchParams();
  for (const key of ["q", "action", "record", "outcome", "role", "from", "to"] as const) {
    const v = f[key];
    if (v) sp.set(key, v);
  }
  if (page && page > 1) sp.set("page", String(page));
  const s = sp.toString();
  return s ? `?${s}` : "";
}

/** Any filter chosen (paging aside). */
export function hasAuditFilter(f: AuditFilter): boolean {
  return Boolean(f.q || f.action || f.record || f.outcome || f.role || f.from || f.to);
}
