/**
 * Audit-log writer: every privileged action passes through here.
 *
 * The audit table is append-only and tamper-evident: each row stores a
 * SHA-256 chain hash over (previousHash + canonicalRow), so deletions or
 * backdated inserts can be detected (verifyAuditChain).
 *
 * `frameworks` is a free-form tag list kept in the hash for backward
 * compatibility; new callers pass control-area codes (e.g. "AUDIT").
 * Never change what hashRow() covers: older rows would stop verifying.
 */

import crypto from "crypto";
import { prisma } from "@/lib/db";
import { scrubForAudit } from "@/lib/compliance/pii";
import type { Classification } from "@/lib/compliance/classification";

export type AuditAction =
  | "LOGIN"
  | "LOGOUT"
  | "LOGIN_FAILED"
  | "READ"
  | "WRITE"
  | "DECISION"
  | "EXPORT"
  | "DELETE"
  | "PERMISSION_DENIED";

export interface AuditOptions {
  actorId?: string | null;
  actorEmail?: string | null;
  actorRole?: string | null;
  action: AuditAction;
  resourceType: string;
  resourceId?: string | null;
  outcome?: "SUCCESS" | "DENIED" | "ERROR";
  severity?: "INFO" | "WARN" | "CRITICAL";
  classification?: Classification;
  ipAddress?: string | null;
  userAgent?: string | null;
  /** Pre-image of the resource — will be scrubbed for PII before persisting. */
  before?: Record<string, unknown> | null;
  /** Post-image of the resource — will be scrubbed for PII before persisting. */
  after?: Record<string, unknown> | null;
  context?: Record<string, unknown> | null;
  /** Comma-joined into the row for cross-cutting auditor queries. */
  frameworks?: string[];
}

/** Postgres advisory lock key that serialises audit chain writes. */
const AUDIT_CHAIN_LOCK = 7_243_911;

/**
 * Time for a new row: now, but always after the last row, so ordering by
 * occurredAt (as the verifier does) is the order the chain was written in.
 */
export function nextOccurredAt(last: Date | null, now: Date = new Date()): Date {
  if (last && now.getTime() <= last.getTime()) return new Date(last.getTime() + 1);
  return now;
}

function hashRow(prevHash: string | null, payload: Record<string, unknown>): string {
  const canonical = JSON.stringify(payload, Object.keys(payload).sort());
  return crypto
    .createHash("sha256")
    .update((prevHash ?? "") + canonical)
    .digest("hex");
}

/**
 * Write one AuditLog row.  Idempotent on caller errors — failures
 * here MUST NOT bubble up and break user-facing flows; we log to
 * stderr (which the host SIEM will scrape) and return.
 */
export async function audit(opts: AuditOptions): Promise<void> {
  try {
    const beforeScrubbed = opts.before ? scrubForAudit(opts.resourceType, opts.before) : null;
    const afterScrubbed = opts.after ? scrubForAudit(opts.resourceType, opts.after) : null;
    // One writer at a time: two concurrent writes that read the same last row
    // would both link to it and fork the chain ("Chain broken"). The lock is
    // released when the transaction ends.
    await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${AUDIT_CHAIN_LOCK})`;
      const last = await tx.auditLog.findFirst({
        orderBy: { occurredAt: "desc" },
        select: { thisHash: true, occurredAt: true },
      });
      const payload: Record<string, unknown> = {
        occurredAt: nextOccurredAt(last?.occurredAt ?? null).toISOString(),
        actorId: opts.actorId ?? null,
        actorEmail: opts.actorEmail ?? null,
        actorRole: opts.actorRole ?? null,
        action: opts.action,
        resourceType: opts.resourceType,
        resourceId: opts.resourceId ?? null,
        outcome: opts.outcome ?? "SUCCESS",
        severity: opts.severity ?? "INFO",
        classification: opts.classification ?? "INTERNAL",
        ipAddress: opts.ipAddress ?? null,
        userAgent: opts.userAgent ?? null,
        beforeJson: beforeScrubbed ? JSON.stringify(beforeScrubbed) : null,
        afterJson: afterScrubbed ? JSON.stringify(afterScrubbed) : null,
        contextJson: opts.context ? JSON.stringify(scrubForAudit(opts.resourceType, opts.context)) : null,
        frameworks: (opts.frameworks ?? []).join(","),
      };
      const thisHash = hashRow(last?.thisHash ?? null, payload);
      await tx.auditLog.create({
        data: {
          ...payload,
          occurredAt: new Date(payload.occurredAt as string),
          prevHash: last?.thisHash ?? null,
          thisHash,
        } as never,
      });
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("[audit] write failed", err);
    // TODO(production): fall back to the local syslog/JSONL spool so a
    // DB outage cannot create an unauditable window.
  }
}

/** Convenience: capture IP + UA from a Next.js request. */
export function networkContext(req: Request): { ipAddress: string | null; userAgent: string | null } {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    req.headers.get("x-real-ip") ??
    null;
  return { ipAddress: ip, userAgent: req.headers.get("user-agent") };
}

/**
 * Verify the hash chain over the audit table.  Returns the index of
 * the first broken link, or null if the chain is intact.  Called from
 * the /admin/compliance/audit verification button.
 */
export async function verifyAuditChain(): Promise<{ ok: boolean; brokenAtId?: string; checked: number }> {
  const rows = await prisma.auditLog.findMany({ orderBy: { occurredAt: "asc" } });
  let prev: string | null = null;
  for (const r of rows) {
    const payload = {
      occurredAt: r.occurredAt.toISOString(),
      actorId: r.actorId,
      actorEmail: r.actorEmail,
      actorRole: r.actorRole,
      action: r.action,
      resourceType: r.resourceType,
      resourceId: r.resourceId,
      outcome: r.outcome,
      severity: r.severity,
      classification: r.classification,
      ipAddress: r.ipAddress,
      userAgent: r.userAgent,
      beforeJson: r.beforeJson,
      afterJson: r.afterJson,
      contextJson: r.contextJson,
      frameworks: r.frameworks,
    };
    const expected = hashRow(prev, payload);
    if (expected !== r.thisHash) {
      return { ok: false, brokenAtId: r.id, checked: rows.length };
    }
    prev = r.thisHash;
  }
  return { ok: true, checked: rows.length };
}
