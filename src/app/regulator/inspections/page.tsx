import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { inspectionScope } from "@/lib/scope";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtDate, fmtDateTime } from "@/lib/format";

export default async function InspectionsPage() {
  const session = (await getSession())!;
  const inspections = await prisma.inspection.findMany({
    where: inspectionScope(session),
    orderBy: [{ completedAt: "asc" }, { scheduledFor: "asc" }],
    include: {
      application: {
        include: { applicant: { select: { name: true } } },
      },
      inspector: { select: { name: true } },
    },
  });

  const upcoming = inspections.filter((i) => !i.completedAt);
  const past = inspections.filter((i) => i.completedAt);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Inspections</h1>
        <p className="text-slate-600 mt-1">
          {upcoming.length} upcoming · {past.length} completed
        </p>
      </div>

      <section>
        <h2 className="text-lg font-bold mb-3">Upcoming</h2>
        <div className="card overflow-hidden">
          <table className="table">
            <thead>
              <tr>
                <th>Scheduled</th>
                <th>Facility</th>
                <th>Type</th>
                <th>Inspector</th>
                <th>Applicant</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {upcoming.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center text-slate-500 py-8 italic">
                    No upcoming inspections.
                  </td>
                </tr>
              ) : (
                upcoming.map((i) => (
                  <tr key={i.id}>
                    <td className="font-medium text-navy-900">{fmtDateTime(i.scheduledFor)}</td>
                    <td>{i.application.centerName}</td>
                    <td>{i.application.licenseType}</td>
                    <td>{i.inspector?.name ?? "—"}</td>
                    <td className="text-slate-600">{i.application.applicant.name}</td>
                    <td className="text-right">
                      <Link
                        href={`/regulator/applications/${i.applicationId}`}
                        className="inline-flex items-center gap-1 text-sm font-semibold text-navy-900 hover:underline"
                      >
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

      {past.length > 0 && (
        <section>
          <h2 className="text-lg font-bold mb-3">Completed</h2>
          <div className="card overflow-hidden">
            <table className="table">
              <thead>
                <tr>
                  <th>Completed</th>
                  <th>Facility</th>
                  <th>Outcome</th>
                  <th>Inspector</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {past.map((i) => (
                  <tr key={i.id}>
                    <td className="text-slate-500">{fmtDate(i.completedAt)}</td>
                    <td className="font-medium text-navy-900">{i.application.centerName}</td>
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
                        {i.outcome ?? "—"}
                      </GenericBadge>
                    </td>
                    <td>{i.inspector?.name ?? "—"}</td>
                    <td className="text-right">
                      <Link
                        href={`/regulator/applications/${i.applicationId}`}
                        className="inline-flex items-center gap-1 text-sm font-semibold text-navy-900 hover:underline"
                      >
                        View <ChevronRight className="h-4 w-4" />
                      </Link>
                    </td>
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
