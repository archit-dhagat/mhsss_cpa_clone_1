import Link from "next/link";
import { ChevronRight, Inbox, ClipboardCheck, ScrollText, Building2 } from "lucide-react";
import { prisma } from "@/lib/db";
import { applicationScope } from "@/lib/scope";
import { StatusBadge } from "@/components/StatusBadge";
import { fmtRelative } from "@/lib/format";
import { getSession } from "@/lib/session";

export default async function RegulatorDashboard() {
  const session = await getSession();
  const scope = session ? applicationScope(session) : { id: "__no_access__" };
  const [submitted, underReview, docsRequested, scheduled, completed, issued, total] = await Promise.all([
    prisma.application.count({ where: { ...scope, status: "SUBMITTED" } }),
    prisma.application.count({ where: { ...scope, status: "UNDER_REVIEW" } }),
    prisma.application.count({ where: { ...scope, status: "DOCS_REQUESTED" } }),
    prisma.application.count({ where: { ...scope, status: "ASSESSMENT_SCHEDULED" } }),
    prisma.application.count({ where: { ...scope, status: "ASSESSMENT_COMPLETE" } }),
    prisma.application.count({ where: { ...scope, status: "LICENSED" } }),
    prisma.application.count({ where: scope }),
  ]);

  const recent = await prisma.application.findMany({
    where: scope,
    orderBy: { updatedAt: "desc" },
    take: 8,
    include: { applicant: { select: { name: true } } },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">
          {session?.name ? `Welcome, ${session.name.split(" ")[0]}` : "Regulator dashboard"}
        </h1>
        <p className="text-slate-600 mt-1">Live operational view of the licensing pipeline.</p>
      </div>

      {/* KPI strip — wraps on small screens, single row on lg+ */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        <Kpi label="Submitted" value={submitted} link="/regulator/applications?status=SUBMITTED" tone="info" />
        <Kpi label="Under review" value={underReview} link="/regulator/applications?status=UNDER_REVIEW" tone="info" />
        <Kpi label="Docs requested" value={docsRequested} link="/regulator/applications?status=DOCS_REQUESTED" tone="warn" />
        <Kpi label="Inspection scheduled" value={scheduled} link="/regulator/applications?status=ASSESSMENT_SCHEDULED" tone="info" />
        <Kpi label="Inspection complete" value={completed} link="/regulator/applications?status=ASSESSMENT_COMPLETE" tone="info" />
        <Kpi label="Licensed" value={issued} link="/regulator/licenses" tone="success" />
        <Kpi label="Total" value={total} link="/regulator/applications" tone="neutral" />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <ActionCard
          href="/regulator/applications?status=SUBMITTED"
          icon={<Inbox className="h-6 w-6" />}
          title="Triage queue"
          body={`${submitted} new submission${submitted === 1 ? "" : "s"} awaiting initial review.`}
        />
        <ActionCard
          href="/regulator/applications?status=ASSESSMENT_COMPLETE"
          icon={<ClipboardCheck className="h-6 w-6" />}
          title="Decisions pending"
          body={`${completed} application${completed === 1 ? "" : "s"} ready for license decision.`}
        />
        <ActionCard
          href="/regulator/licenses"
          icon={<ScrollText className="h-6 w-6" />}
          title="Active licenses"
          body={`${issued} issued license${issued === 1 ? "" : "s"} on file.`}
        />
      </div>

      <section>
        <div className="flex justify-between items-center mb-3">
          <h2 className="text-lg font-bold">Recent activity</h2>
          <Link
            href="/regulator/applications"
            className="text-sm font-semibold text-navy-900 hover:underline inline-flex items-center gap-1"
          >
            View all <ChevronRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="card overflow-hidden">
          <table className="table">
            <thead>
              <tr>
                <th>Center / Home</th>
                <th>Applicant</th>
                <th>Type</th>
                <th>Status</th>
                <th>Last update</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {recent.map((a) => (
                <tr key={a.id}>
                  <td className="font-medium text-navy-900">{a.centerName}</td>
                  <td className="text-slate-600">{a.applicant.name}</td>
                  <td>{a.licenseType}</td>
                  <td><StatusBadge status={a.status} /></td>
                  <td className="text-slate-500">{fmtRelative(a.updatedAt)}</td>
                  <td className="text-right">
                    <Link
                      href={`/regulator/applications/${a.id}`}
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
      </section>
    </div>
  );
}

function Kpi({
  label,
  value,
  link,
  tone,
}: {
  label: string;
  value: number;
  link: string;
  tone: "info" | "warn" | "success" | "neutral";
}) {
  const colors = {
    info: "border-sky-200 hover:border-sky-300",
    warn: "border-amber-300 bg-amber-50/50 hover:border-amber-400",
    success: "border-emerald-200 hover:border-emerald-300",
    neutral: "border-slate-200 hover:border-slate-300",
  };
  return (
    <Link
      href={link}
      className={`rounded-lg border-2 bg-white p-3 transition ${colors[tone]}`}
    >
      <div className="text-[10px] uppercase tracking-wider font-semibold text-slate-500">{label}</div>
      <div className="text-2xl font-bold text-navy-900 mt-1">{value}</div>
    </Link>
  );
}

function ActionCard({
  href,
  icon,
  title,
  body,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <Link
      href={href}
      className="card card-body group hover:border-accent-500 transition"
    >
      <div className="text-accent-500 mb-2">{icon}</div>
      <div className="font-bold text-navy-900">{title}</div>
      <div className="text-sm text-slate-600 mt-1">{body}</div>
      <div className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-navy-900">
        Open <ChevronRight className="h-4 w-4 group-hover:translate-x-1 transition" />
      </div>
    </Link>
  );
}
