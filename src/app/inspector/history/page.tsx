import Link from "next/link";
import { History, ChevronRight } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const session = (await getSession())!;
  const where = session.role === "ADMIN" ? {} : { inspectorId: session.userId };
  const completed = await prisma.inspection.findMany({
    where: { ...where, completedAt: { not: null } },
    orderBy: { completedAt: "desc" },
    take: 200,
    include: {
      application: { select: { centerName: true, licenseType: true, city: true, state: true } },
      findings: true,
    },
  });

  const total = completed.length;
  const passed = completed.filter((i) => i.outcome === "PASSED").length;
  const poc = completed.filter((i) => i.outcome === "PASSED_WITH_DEFICIENCIES").length;
  const failed = completed.filter((i) => i.outcome === "FAILED").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <History className="h-7 w-7 text-accent-500" /> Inspection history
        </h1>
        <p className="text-slate-600 mt-1">
          {total} completed inspection{total === 1 ? "" : "s"} ·{" "}
          <span className="text-emerald-700 font-semibold">{passed} passed</span> ·{" "}
          <span className="text-amber-700 font-semibold">{poc} POC</span> ·{" "}
          <span className="text-red-700 font-semibold">{failed} failed</span>
        </p>
      </div>

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Completed</th>
              <th>Facility</th>
              <th>Type</th>
              <th>Outcome</th>
              <th>Findings</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {completed.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center text-slate-500 py-8 italic">
                  No completed inspections yet.
                </td>
              </tr>
            ) : (
              completed.map((i) => (
                <tr key={i.id}>
                  <td className="text-slate-600">{fmtDate(i.completedAt)}</td>
                  <td>
                    <div className="font-medium text-navy-900">{i.application.centerName}</div>
                    <div className="text-xs text-slate-500">
                      {i.application.city}, {i.application.state}
                    </div>
                  </td>
                  <td>{i.application.licenseType}</td>
                  <td>
                    <GenericBadge
                      tone={
                        i.outcome === "PASSED"
                          ? "success"
                          : i.outcome === "PASSED_WITH_DEFICIENCIES"
                          ? "warn"
                          : "danger"
                      }
                    >
                      {(i.outcome ?? "—").replace(/_/g, " ")}
                    </GenericBadge>
                  </td>
                  <td>{i.findings.length}</td>
                  <td className="text-right">
                    <Link
                      href={`/inspector/inspections/${i.id}`}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-navy-700 hover:underline"
                    >
                      View <ChevronRight className="h-4 w-4" />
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
