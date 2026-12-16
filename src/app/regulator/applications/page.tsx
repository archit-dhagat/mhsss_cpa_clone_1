import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { applicationScope } from "@/lib/scope";
import { StatusBadge } from "@/components/StatusBadge";
import { fmtDate, fmtRelative } from "@/lib/format";
import { APP_STATUS_LABEL, type AppStatus } from "@/lib/statuses";

const FILTER_OPTIONS: AppStatus[] = [
  "SUBMITTED",
  "UNDER_REVIEW",
  "DOCS_REQUESTED",
  "EXTERNAL_CHECKS",
  "REGISTERED",
  "ASSESSMENT_SCHEDULED",
  "ASSESSMENT_COMPLETE",
  "COMPLIANCE_NOTICE",
  "LICENSED",
  "PROVISIONAL",
  "REFUSED",
];

export default async function ApplicationsQueue({
  searchParams,
}: {
  searchParams: { status?: string; type?: string };
}) {
  const statusFilter = searchParams.status as AppStatus | undefined;
  const typeFilter = searchParams.type;

  const session = (await getSession())!;
  const apps = await prisma.application.findMany({
    where: {
      ...applicationScope(session),
      ...(statusFilter ? { status: statusFilter } : {}),
      ...(typeFilter ? { licenseType: typeFilter } : {}),
      // Hide drafts (applicant-only)
      ...(statusFilter ? {} : { status: { not: "DRAFT" } }),
    },
    orderBy: [{ submittedAt: "asc" }, { updatedAt: "desc" }],
    include: {
      applicant: { select: { name: true, email: true } },
      reviewer: { select: { name: true } },
      _count: { select: { documents: true } },
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-bold">Applications</h1>
          <p className="text-slate-600 mt-1">
            {apps.length} application{apps.length === 1 ? "" : "s"}
            {statusFilter && ` · filtered: ${APP_STATUS_LABEL[statusFilter]}`}
          </p>
        </div>
      </div>

      {/* Filter chips */}
      <div className="flex flex-wrap gap-2">
        <FilterChip label="All" href="/regulator/applications" active={!statusFilter} />
        {FILTER_OPTIONS.map((s) => (
          <FilterChip
            key={s}
            label={APP_STATUS_LABEL[s]}
            href={`/regulator/applications?status=${s}`}
            active={statusFilter === s}
          />
        ))}
      </div>

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Center / Home</th>
              <th>Applicant</th>
              <th>Type</th>
              <th>County</th>
              <th>Status</th>
              <th>Reviewer</th>
              <th>Submitted</th>
              <th>Last update</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {apps.length === 0 ? (
              <tr>
                <td colSpan={10} className="text-center text-slate-500 py-12 italic">
                  No applications match this filter.
                </td>
              </tr>
            ) : (
              apps.map((a) => (
                <tr key={a.id}>
                  <td className="font-mono text-xs text-slate-500">
                    {a.id.slice(-8).toUpperCase()}
                  </td>
                  <td className="font-medium text-navy-900">{a.centerName}</td>
                  <td>
                    <div className="text-sm">{a.applicant.name}</div>
                    <div className="text-xs text-slate-500">{a.applicant.email}</div>
                  </td>
                  <td>{a.licenseType}</td>
                  <td className="text-slate-600">{a.county}</td>
                  <td><StatusBadge status={a.status} /></td>
                  <td className="text-slate-600">{a.reviewer?.name ?? "—"}</td>
                  <td className="text-slate-500">{fmtDate(a.submittedAt)}</td>
                  <td className="text-slate-500">{fmtRelative(a.updatedAt)}</td>
                  <td className="text-right">
                    <Link
                      href={`/regulator/applications/${a.id}`}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-navy-900 hover:underline"
                    >
                      Review <ChevronRight className="h-4 w-4" />
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function FilterChip({
  label,
  href,
  active,
}: {
  label: string;
  href: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
        active
          ? "bg-navy-900 text-white border-navy-900"
          : "bg-white text-slate-700 border-slate-300 hover:border-slate-400"
      }`}
    >
      {label}
    </Link>
  );
}
