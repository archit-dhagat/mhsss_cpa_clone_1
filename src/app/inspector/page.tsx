import Link from "next/link";
import { ChevronRight, ClipboardCheck, CalendarDays, CheckCircle2, MapPin } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtDate, fmtDateTime, fmtRelative } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function InspectorHome() {
  const session = (await getSession())!;

  // Inspector sees only inspections assigned to them (admins see all)
  const where = session.role === "ADMIN" ? {} : { inspectorId: session.userId };

  const inspections = await prisma.inspection.findMany({
    where,
    orderBy: [{ completedAt: "asc" }, { scheduledFor: "asc" }],
    include: {
      application: {
        include: { applicant: { select: { name: true } } },
      },
    },
  });

  const upcoming = inspections.filter((i) => !i.completedAt);
  const today = upcoming.filter(
    (i) => new Date(i.scheduledFor).toDateString() === new Date().toDateString()
  );
  const completed = inspections.filter((i) => i.completedAt);
  const recentlyCompleted = completed.slice(-5).reverse();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Welcome, {session.name.split(" ")[0]}</h1>
        <p className="text-slate-600 mt-1">
          {today.length > 0
            ? `${today.length} inspection${today.length === 1 ? "" : "s"} on your schedule today.`
            : `${upcoming.length} upcoming inspection${upcoming.length === 1 ? "" : "s"} assigned to you.`}
        </p>
      </div>

      {/* KPI tiles */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Kpi icon={<CalendarDays className="h-4 w-4" />} label="Today" value={today.length} tone={today.length > 0 ? "warn" : "neutral"} />
        <Kpi icon={<ClipboardCheck className="h-4 w-4" />} label="Upcoming" value={upcoming.length} tone="info" />
        <Kpi icon={<CheckCircle2 className="h-4 w-4" />} label="Completed (YTD)" value={completed.length} tone="success" />
        <Kpi
          icon={<ClipboardCheck className="h-4 w-4" />}
          label="Pass rate"
          value={
            completed.length === 0
              ? "—"
              : `${Math.round(
                  (completed.filter((i) => i.outcome === "PASSED").length / completed.length) * 100
                )}%`
          }
          tone="neutral"
        />
      </div>

      {/* Today's list (priority) */}
      {today.length > 0 && (
        <section>
          <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-accent-500" /> Today
          </h2>
          <div className="space-y-2">
            {today.map((i) => (
              <Link
                key={i.id}
                href={`/inspector/inspections/${i.id}`}
                className="card card-body flex items-center justify-between hover:shadow-md transition border-l-4 border-l-accent-500"
              >
                <div>
                  <div className="font-bold text-navy-900">{i.application.centerName}</div>
                  <div className="text-sm text-slate-600 mt-0.5 flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" /> {i.application.city}, {i.application.state}
                    </span>
                    <span>·</span>
                    <span>{i.application.licenseType}</span>
                    <span>·</span>
                    <span>{fmtDateTime(i.scheduledFor)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <GenericBadge tone="warn">Scheduled</GenericBadge>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Upcoming */}
      <section>
        <h2 className="text-lg font-bold mb-3">Upcoming queue</h2>
        <div className="card overflow-hidden">
          <table className="table">
            <thead>
              <tr>
                <th>Scheduled</th>
                <th>Facility</th>
                <th>Type</th>
                <th>Applicant</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {upcoming.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center text-slate-500 py-8 italic">
                    No upcoming inspections assigned to you. New assignments will appear here as
                    regulators schedule them.
                  </td>
                </tr>
              ) : (
                upcoming.map((i) => (
                  <tr key={i.id}>
                    <td>
                      <div className="font-medium text-navy-900">{fmtDateTime(i.scheduledFor)}</div>
                      <div className="text-xs text-slate-500">{fmtRelative(i.scheduledFor)}</div>
                    </td>
                    <td>{i.application.centerName}</td>
                    <td>{i.application.licenseType}</td>
                    <td className="text-slate-600">{i.application.applicant.name}</td>
                    <td>
                      <GenericBadge tone="info">
                        {i.application.status.replace(/_/g, " ")}
                      </GenericBadge>
                    </td>
                    <td className="text-right">
                      <Link
                        href={`/inspector/inspections/${i.id}`}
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

      {/* Recently completed */}
      {recentlyCompleted.length > 0 && (
        <section>
          <h2 className="text-lg font-bold mb-3">Recently completed</h2>
          <div className="card overflow-hidden">
            <table className="table">
              <thead>
                <tr>
                  <th>Completed</th>
                  <th>Facility</th>
                  <th>Outcome</th>
                  <th>Notes</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {recentlyCompleted.map((i) => (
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
                        {(i.outcome ?? "—").replace(/_/g, " ")}
                      </GenericBadge>
                    </td>
                    <td className="text-xs text-slate-600 max-w-md truncate">{i.notes ?? "—"}</td>
                    <td className="text-right">
                      <Link
                        href={`/inspector/inspections/${i.id}`}
                        className="text-sm text-navy-700 hover:underline"
                      >
                        View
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

function Kpi({
  icon,
  label,
  value,
  tone = "neutral",
}: {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  tone?: "neutral" | "info" | "warn" | "success";
}) {
  const ring =
    tone === "info"
      ? "ring-sky-200 bg-sky-50/60"
      : tone === "warn"
      ? "ring-amber-200 bg-amber-50/60"
      : tone === "success"
      ? "ring-emerald-200 bg-emerald-50/60"
      : "ring-slate-200 bg-white";
  return (
    <div className={`rounded-lg ring-1 p-3 ${ring}`}>
      <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold inline-flex items-center gap-1">
        {icon} {label}
      </div>
      <div className="text-2xl font-bold text-navy-900 mt-1">{value}</div>
    </div>
  );
}
