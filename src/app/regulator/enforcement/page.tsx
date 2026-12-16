import Link from "next/link";
import { ChevronRight, AlertTriangle } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { adverseActionScope } from "@/lib/scope";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtDate, fmtMoney } from "@/lib/format";

const CAT_TONE: Record<string, "info" | "warn" | "danger"> = {
  PREVENTION: "info",
  INTERMEDIATE: "warn",
  CLOSURE: "danger",
};

export default async function EnforcementList() {
  const session = (await getSession())!;
  const cases = await prisma.adverseAction.findMany({
    where: adverseActionScope(session),
    orderBy: { createdAt: "desc" },
    include: { facility: true, _count: { select: { findings: true } } },
  });

  const open = cases.filter((c) => !c.resolvedAt);
  const closed = cases.filter((c) => c.resolvedAt);

  const totalFinesOpen = open.reduce((sum, c) => sum + (c.fineAmount ?? 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <AlertTriangle className="h-7 w-7 text-accent-500" /> Enforcement
        </h1>
        <p className="text-slate-600 mt-1">
          {open.length} open case{open.length === 1 ? "" : "s"} · {closed.length} resolved
        </p>
      </div>

      <div className="grid grid-cols-4 gap-3">
        <Kpi label="Open cases" value={open.length} tone="warn" />
        <Kpi label="Total open fines" value={fmtMoney(totalFinesOpen)} tone="danger" />
        <Kpi label="On appeal" value={open.filter((c) => c.status === "APPEAL_PENDING").length} tone="info" />
        <Kpi label="Resolved YTD" value={closed.length} tone="success" />
      </div>

      <section>
        <h2 className="text-lg font-bold mb-3">Open</h2>
        <div className="card overflow-hidden">
          <table className="table">
            <thead>
              <tr>
                <th>Case #</th>
                <th>Facility</th>
                <th>Category</th>
                <th>Action</th>
                <th>Class / History</th>
                <th>Fine</th>
                <th>Status</th>
                <th>Issued</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {open.length === 0 ? (
                <tr><td colSpan={9} className="text-center text-slate-500 py-8 italic">No open cases.</td></tr>
              ) : (
                open.map((c) => (
                  <tr key={c.id}>
                    <td className="font-mono text-xs">{c.caseNumber}</td>
                    <td className="font-medium text-navy-900">{c.facility.name}</td>
                    <td>
                      <GenericBadge tone={CAT_TONE[c.category] ?? "neutral"}>{c.category}</GenericBadge>
                    </td>
                    <td className="text-xs">{c.actionType.replace(/_/g, " ").toLowerCase()}</td>
                    <td className="text-xs text-slate-600">
                      Class {c.violationClass} · Level {c.historyLevel}
                    </td>
                    <td>{c.fineAmount ? fmtMoney(c.fineAmount) : "—"}</td>
                    <td>
                      <GenericBadge tone={c.status === "APPEAL_PENDING" ? "info" : "warn"}>
                        {c.status.replace(/_/g, " ").toLowerCase()}
                      </GenericBadge>
                    </td>
                    <td className="text-slate-500">{fmtDate(c.createdAt)}</td>
                    <td className="text-right">
                      <Link href={`/regulator/enforcement/${c.id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-navy-900 hover:underline">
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

      {closed.length > 0 && (
        <section>
          <h2 className="text-lg font-bold mb-3">Resolved</h2>
          <div className="card overflow-hidden">
            <table className="table">
              <thead>
                <tr>
                  <th>Case #</th>
                  <th>Facility</th>
                  <th>Action</th>
                  <th>Outcome</th>
                  <th>Resolved</th>
                </tr>
              </thead>
              <tbody>
                {closed.map((c) => (
                  <tr key={c.id}>
                    <td className="font-mono text-xs">{c.caseNumber}</td>
                    <td>{c.facility.name}</td>
                    <td className="text-xs">{c.actionType.replace(/_/g, " ").toLowerCase()}</td>
                    <td><GenericBadge tone="success">{c.status.replace(/_/g, " ").toLowerCase()}</GenericBadge></td>
                    <td className="text-slate-500">{fmtDate(c.resolvedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

function Kpi({ label, value, tone }: { label: string; value: number | string; tone: "info" | "warn" | "danger" | "success" }) {
  const colors = {
    info: "text-sky-700 bg-sky-50 border-sky-200",
    warn: "text-amber-700 bg-amber-50 border-amber-200",
    danger: "text-red-700 bg-red-50 border-red-200",
    success: "text-emerald-700 bg-emerald-50 border-emerald-200",
  };
  return (
    <div className={`rounded-lg border p-3 ${colors[tone]}`}>
      <div className="text-xs uppercase tracking-wider font-semibold opacity-80">{label}</div>
      <div className="text-2xl font-bold mt-1">{value}</div>
    </div>
  );
}
