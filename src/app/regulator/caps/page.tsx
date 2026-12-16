import Link from "next/link";
import { ChevronRight, HandCoins } from "lucide-react";
import { prisma } from "@/lib/db";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtDate, fmtMoney } from "@/lib/format";
import { humanStatus } from "@/lib/statuses";

export default async function CapsRegulatorIndex() {
  const [submitted, approved, denied, total] = await Promise.all([
    prisma.capsApplication.count({ where: { status: "SUBMITTED" } }),
    prisma.capsApplication.count({ where: { status: "APPROVED" } }),
    prisma.capsApplication.count({ where: { status: "DENIED" } }),
    prisma.capsApplication.count(),
  ]);

  const apps = await prisma.capsApplication.findMany({
    orderBy: [{ submittedAt: "asc" }, { updatedAt: "desc" }],
    include: {
      applicant: { select: { name: true, email: true } },
      _count: { select: { children: true, scholarships: true } },
    },
  });

  const recentPayments = await prisma.capsPayment.findMany({
    orderBy: { createdAt: "desc" },
    include: { facility: true },
    take: 6,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Family subsidy (CFS)</h1>
        <p className="text-slate-600 mt-1">Eligibility cases and provider payments.</p>
      </div>

      <div className="grid grid-cols-4 gap-3">
        <Kpi label="Total cases" value={total} tone="neutral" />
        <Kpi label="Submitted" value={submitted} tone="info" />
        <Kpi label="Approved" value={approved} tone="success" />
        <Kpi label="Denied" value={denied} tone="danger" />
      </div>

      <section>
        <h2 className="text-lg font-bold mb-3">Cases</h2>
        <div className="card overflow-hidden">
          <table className="table">
            <thead>
              <tr>
                <th>Case #</th>
                <th>Family</th>
                <th>Status</th>
                <th>HH size</th>
                <th>SMI %</th>
                <th>Activity</th>
                <th>Priority</th>
                <th>Children</th>
                <th>Submitted</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {apps.length === 0 ? (
                <tr><td colSpan={10} className="text-center text-slate-500 py-8 italic">No subsidy cases.</td></tr>
              ) : (
                apps.map((a) => (
                  <tr key={a.id}>
                    <td className="font-mono text-xs">{a.caseNumber}</td>
                    <td>
                      <div className="text-sm">{a.applicant.name}</div>
                      <div className="text-xs text-slate-500">{a.applicant.email}</div>
                    </td>
                    <td>
                      <GenericBadge tone={a.status === "APPROVED" ? "success" : a.status === "DENIED" ? "danger" : "info"}>
                        {humanStatus(a.status)}
                      </GenericBadge>
                    </td>
                    <td>{a.householdSize}</td>
                    <td>
                      <span className={a.smiPercent < 85 ? "text-emerald-700 font-semibold" : "text-amber-700 font-semibold"}>
                        {a.smiPercent}%
                      </span>
                    </td>
                    <td className="text-xs">{a.activityType ? `${a.activityType} (${a.activityHoursPerWeek}h)` : "—"}</td>
                    <td className="text-xs">{a.priorityGroup ?? "—"}</td>
                    <td>{a._count.children}</td>
                    <td className="text-slate-500">{fmtDate(a.submittedAt)}</td>
                    <td className="text-right">
                      <Link href={`/regulator/caps/${a.id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-navy-900 hover:underline">
                        Open <ChevronRight className="h-4 w-4" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
          <HandCoins className="h-5 w-5 text-accent-500" /> Recent provider payments
        </h2>
        <div className="card overflow-hidden">
          <table className="table">
            <thead>
              <tr>
                <th>Provider</th>
                <th>Period</th>
                <th>Children</th>
                <th>Days attended</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Paid</th>
              </tr>
            </thead>
            <tbody>
              {recentPayments.map((p) => (
                <tr key={p.id}>
                  <td className="font-medium text-navy-900">{p.facility.name}</td>
                  <td className="text-slate-600">
                    {fmtDate(p.periodStart)} – {fmtDate(p.periodEnd)}
                  </td>
                  <td>{p.totalChildren}</td>
                  <td>{p.totalDaysAttended}</td>
                  <td className="font-bold">{fmtMoney(p.amount)}</td>
                  <td>
                    <GenericBadge tone={p.status === "PAID" ? "success" : "warn"}>{p.status}</GenericBadge>
                  </td>
                  <td className="text-slate-500">{fmtDate(p.paidAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Kpi({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "info" | "success" | "danger" | "neutral";
}) {
  const colors = {
    info: "text-sky-700 bg-sky-50 border-sky-200",
    success: "text-emerald-700 bg-emerald-50 border-emerald-200",
    danger: "text-red-700 bg-red-50 border-red-200",
    neutral: "text-slate-700 bg-white border-slate-200",
  };
  return (
    <div className={`rounded-lg border p-4 ${colors[tone]}`}>
      <div className="text-xs uppercase tracking-wider font-semibold opacity-80">{label}</div>
      <div className="text-3xl font-bold mt-1">{value}</div>
    </div>
  );
}
