import Link from "next/link";
import { CheckCircle2, ChevronLeft, ChevronRight, Download, XCircle } from "lucide-react";
import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { RecordList } from "@/components/staff/RecordList";
import { fmtDateTime } from "@/lib/format";
import { verifyAuditChain } from "@/lib/compliance/audit";
import { CLASSIFICATION_LABEL, CLASSIFICATION_TONE, type Classification } from "@/lib/compliance/classification";
import { ROLE_LABEL_GY } from "@/lib/roles";
import type { Role } from "@/lib/session";
import { cn } from "@/lib/cn";
import { SubPageHeader, plain } from "../_lib/SubPage";
import { ACTION_LABEL, OUTCOME, actionLabel, resourceLabel } from "../_lib/audit-labels";
import { AUDIT_PAGE_SIZE, AUDIT_ROLES, auditQuery, auditWhere, hasAuditFilter, parseAuditFilter } from "../_lib/audit-filter";

export const dynamic = "force-dynamic";

const CONTROL = "input min-h-[2.75rem] py-2 text-[0.9375rem]";

export default async function AuditLogPage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const { filter } = parseAuditFilter(searchParams);
  const where = auditWhere(filter);

  const [matching, total, chain, types] = await Promise.all([
    prisma.auditLog.count({ where }),
    prisma.auditLog.count(),
    verifyAuditChain(),
    prisma.auditLog.groupBy({ by: ["resourceType"], orderBy: { resourceType: "asc" } }),
  ]);
  const pages = Math.max(1, Math.ceil(matching / AUDIT_PAGE_SIZE));
  const page = Math.min(filter.page, pages);
  const rows = await prisma.auditLog.findMany({
    where,
    orderBy: { occurredAt: "desc" },
    skip: (page - 1) * AUDIT_PAGE_SIZE,
    take: AUDIT_PAGE_SIZE,
  });
  const first = matching === 0 ? 0 : (page - 1) * AUDIT_PAGE_SIZE + 1;
  const last = (page - 1) * AUDIT_PAGE_SIZE + rows.length;
  const filtered = hasAuditFilter(filter);

  return (
    <div className="space-y-6">
      <SubPageHeader title="Audit log" />

      <div className="card card-body flex flex-wrap items-center justify-between gap-3">
        {chain.ok ? (
          <p className="flex items-center gap-2 text-lg font-semibold text-success-700">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" /> Chain verified · {chain.checked} entries
          </p>
        ) : (
          <p className="flex items-center gap-2 text-lg font-semibold text-danger-700">
            <XCircle className="h-6 w-6" aria-hidden="true" /> Chain broken
          </p>
        )}
        <a href={`/api/admin/audit/export${auditQuery(filter)}`} className={buttonVariants({ variant: "secondary", size: "sm" })} download>
          <Download className="h-4 w-4" aria-hidden="true" /> Export CSV
        </a>
      </div>

      <form method="get" action="/admin/compliance/audit" aria-label="Filter the audit log" className="card card-body">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="audit-q" className="mb-1 block text-sm text-muted">
              Email or record
            </label>
            <input id="audit-q" name="q" type="search" maxLength={100} defaultValue={filter.q ?? ""} className={CONTROL} />
          </div>
          <div>
            <label htmlFor="audit-action" className="mb-1 block text-sm text-muted">
              Action
            </label>
            <select id="audit-action" name="action" defaultValue={filter.action ?? ""} className={CONTROL}>
              <option value="">All actions</option>
              {Object.entries(ACTION_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="audit-record" className="mb-1 block text-sm text-muted">
              Record
            </label>
            <select id="audit-record" name="record" defaultValue={filter.record ?? ""} className={CONTROL}>
              <option value="">All records</option>
              {types.map((t) => (
                <option key={t.resourceType} value={t.resourceType}>
                  {resourceLabel(t.resourceType)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="audit-role" className="mb-1 block text-sm text-muted">
              Role
            </label>
            <select id="audit-role" name="role" defaultValue={filter.role ?? ""} className={CONTROL}>
              <option value="">All roles</option>
              {AUDIT_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABEL_GY[r as Role] ?? plain(r)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="audit-outcome" className="mb-1 block text-sm text-muted">
              Outcome
            </label>
            <select id="audit-outcome" name="outcome" defaultValue={filter.outcome ?? ""} className={CONTROL}>
              <option value="">All outcomes</option>
              {Object.entries(OUTCOME).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="audit-from" className="mb-1 block text-sm text-muted">
              From
            </label>
            <input id="audit-from" name="from" type="date" defaultValue={filter.from ?? ""} className={CONTROL} />
          </div>
          <div>
            <label htmlFor="audit-to" className="mb-1 block text-sm text-muted">
              To
            </label>
            <input id="audit-to" name="to" type="date" defaultValue={filter.to ?? ""} className={CONTROL} />
          </div>
          <div className="flex items-end gap-2">
            <button type="submit" className={cn(buttonVariants({ variant: "primary" }), "flex-1")}>
              Filter
            </button>
            {filtered && (
              <Link href="/admin/compliance/audit" className={cn(buttonVariants({ variant: "secondary" }), "flex-1")}>
                Clear
              </Link>
            )}
          </div>
        </div>
      </form>

      <RecordList
        titleHeader="Action"
        empty={filtered ? "No audit events match" : "No audit events yet"}
        columns={["Who", "Record", "Data", "Outcome"]}
        rows={rows.map((r) => {
          const out = OUTCOME[r.outcome];
          const cls = r.classification as Classification;
          return {
            id: r.id,
            href: `/admin/compliance/audit/${r.id}`,
            title: actionLabel(r.action),
            subtitle: fmtDateTime(r.occurredAt),
            cells: [
              <span key="w" className="block min-w-0">
                <span className="block truncate">{r.actorEmail ?? "—"}</span>
                {r.actorRole && (
                  <span className="block text-sm text-muted">{ROLE_LABEL_GY[r.actorRole as Role] ?? plain(r.actorRole)}</span>
                )}
              </span>,
              resourceLabel(r.resourceType),
              <Badge key="c" tone={CLASSIFICATION_TONE[cls] ?? "neutral"}>
                {CLASSIFICATION_LABEL[cls] ?? plain(r.classification)}
              </Badge>,
              <Badge key="o" tone={out?.tone ?? "neutral"} dot>
                {out?.label ?? plain(r.outcome)}
              </Badge>,
            ],
          };
        })}
      />

      <nav aria-label="Audit log pages" className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[0.9375rem] text-muted">
          {first}–{last} of {matching}
          {filtered ? ` (${total} in all)` : ""}
        </p>
        <div className="flex gap-2">
          {page > 1 && (
            <Link href={`/admin/compliance/audit${auditQuery(filter, page - 1)}`} className={buttonVariants({ variant: "secondary", size: "sm" })} rel="prev">
              <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Previous
            </Link>
          )}
          {page < pages && (
            <Link href={`/admin/compliance/audit${auditQuery(filter, page + 1)}`} className={buttonVariants({ variant: "secondary", size: "sm" })} rel="next">
              Next <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </div>
      </nav>
    </div>
  );
}
