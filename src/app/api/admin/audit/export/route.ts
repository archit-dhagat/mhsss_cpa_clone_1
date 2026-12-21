import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { audit, networkContext } from "@/lib/compliance/audit";
import { toCsv } from "@/app/regulator/training/_lib/export-csv";
import { actionLabel, resourceLabel } from "@/app/admin/compliance/_lib/audit-labels";
import { AUDIT_EXPORT_MAX, auditWhere, parseAuditFilter } from "@/app/admin/compliance/_lib/audit-filter";

// ADMIN only: the audit log as CSV, with the same filters as the audit log
// page. The audit log is national, so no region scope applies. Capped at
// AUDIT_EXPORT_MAX rows, newest first; the export itself is audited.

export const dynamic = "force-dynamic";

const HEADER = [
  "Time (UTC)",
  "Action",
  "Actor email",
  "Actor role",
  "Record type",
  "Record id",
  "Outcome",
  "Data",
  "Severity",
  "IP address",
  "Entry hash",
];

export async function GET(req: NextRequest) {
  const g = await requireRole(["ADMIN"]);
  if (!g.ok) return g.response;

  const { filter, invalid } = parseAuditFilter(req.nextUrl.searchParams);
  if (invalid.length) return NextResponse.json({ error: `Invalid filter: ${invalid.join(", ")}.` }, { status: 400 });
  const where = auditWhere(filter);

  const [matching, rows] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({ where, orderBy: { occurredAt: "desc" }, take: AUDIT_EXPORT_MAX }),
  ]);

  const csv = toCsv([
    HEADER,
    ...rows.map((r) => [
      r.occurredAt.toISOString(),
      actionLabel(r.action),
      r.actorEmail,
      r.actorRole,
      resourceLabel(r.resourceType),
      r.resourceId,
      r.outcome,
      r.classification,
      r.severity,
      r.ipAddress,
      r.thisHash,
    ]),
  ]);

  const { page: _page, ...filters } = filter;
  await audit({
    action: "EXPORT",
    resourceType: "AuditLog",
    actorId: g.session.userId,
    actorEmail: g.session.email,
    actorRole: g.session.role,
    classification: "CONFIDENTIAL",
    severity: "WARN",
    context: { rows: rows.length, matching, truncated: matching > rows.length, filters },
    ...networkContext(req),
    frameworks: ["AUDIT"],
  });

  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="audit-log-${date}.csv"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
