import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { prisma } from "@/lib/db";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtDate, fmtRelative } from "@/lib/format";
import { humanStatus } from "@/lib/statuses";

const STATUS_TONE: Record<string, "info" | "warn" | "success" | "danger" | "neutral"> = {
  APPLICATION_SUBMITTED: "info",
  DIRECTOR_APPROVAL_PENDING: "warn",
  LIVESCAN_SCHEDULED: "info",
  BIOMETRICS_CAPTURED: "info",
  SEARCHES_IN_PROGRESS: "info",
  DETERMINATION_NATIONAL: "success",
  DETERMINATION_COMPREHENSIVE: "success",
  UNSATISFACTORY: "danger",
  APPEAL_FILED: "warn",
  EXPIRED: "neutral",
};

export default async function BackgroundChecksList() {
  const checks = await prisma.backgroundCheck.findMany({
    orderBy: { appliedAt: "desc" },
    include: { subject: true, _count: { select: { events: true } } },
  });

  const counts = checks.reduce<Record<string, number>>((acc, c) => {
    acc[c.status] = (acc[c.status] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Background checks</h1>
        <p className="text-slate-600 mt-1">{checks.length} background check{checks.length === 1 ? "" : "s"} in pipeline.</p>
      </div>

      <div className="grid grid-cols-6 gap-3">
        <Kpi label="Submitted" value={counts.APPLICATION_SUBMITTED ?? 0} />
        <Kpi label="Livescan" value={(counts.LIVESCAN_SCHEDULED ?? 0) + (counts.BIOMETRICS_CAPTURED ?? 0)} />
        <Kpi label="In review" value={counts.SEARCHES_IN_PROGRESS ?? 0} />
        <Kpi label="National" value={counts.DETERMINATION_NATIONAL ?? 0} tone="success" />
        <Kpi label="Comprehensive" value={counts.DETERMINATION_COMPREHENSIVE ?? 0} tone="success" />
        <Kpi label="Unsatisfactory" value={counts.UNSATISFACTORY ?? 0} tone="danger" />
      </div>

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Subject</th>
              <th>Type</th>
              <th>Status</th>
              <th>UEID</th>
              <th>Applied</th>
              <th>Decided</th>
              <th>Expires</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {checks.map((c) => (
              <tr key={c.id}>
                <td>
                  <div className="font-medium">{c.subject.name}</div>
                  <div className="text-xs text-slate-500">{c.subject.email}</div>
                </td>
                <td className="text-xs">{humanStatus(c.applicantType)}</td>
                <td>
                  <GenericBadge tone={STATUS_TONE[c.status] ?? "neutral"}>
                    {humanStatus(c.status)}
                  </GenericBadge>
                </td>
                <td className="font-mono text-xs">{c.ueid ?? "—"}</td>
                <td className="text-slate-500">{fmtRelative(c.appliedAt)}</td>
                <td className="text-slate-500">{fmtDate(c.decidedAt)}</td>
                <td className="text-slate-500">{fmtDate(c.expiresAt)}</td>
                <td className="text-right">
                  <Link
                    href={`/regulator/background-checks/${c.id}`}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-navy-900 hover:underline"
                  >
                    Open <ChevronRight className="h-4 w-4" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Kpi({ label, value, tone = "neutral" }: { label: string; value: number; tone?: "info" | "success" | "danger" | "neutral" }) {
  const colors = {
    info: "text-sky-700 bg-sky-50 border-sky-200",
    success: "text-emerald-700 bg-emerald-50 border-emerald-200",
    danger: "text-red-700 bg-red-50 border-red-200",
    neutral: "text-slate-700 bg-white border-slate-200",
  };
  return (
    <div className={`rounded-lg border p-3 ${colors[tone]}`}>
      <div className="text-xs uppercase tracking-wider font-semibold opacity-80">{label}</div>
      <div className="text-2xl font-bold mt-1">{value}</div>
    </div>
  );
}
