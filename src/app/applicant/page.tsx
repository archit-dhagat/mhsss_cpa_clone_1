import Link from "next/link";
import { FilePlus, ChevronRight, FileText, ClipboardCheck, ScrollText } from "lucide-react";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/db";
import { StatusBadge } from "@/components/StatusBadge";
import { fmtDate, fmtRelative } from "@/lib/format";

export default async function ApplicantDashboard() {
  const session = (await getSession())!;
  const applications = await prisma.application.findMany({
    where: { applicantId: session.userId },
    orderBy: { updatedAt: "desc" },
    include: {
      _count: { select: { documents: true, events: true } },
      license: true,
    },
  });

  const inProgress = applications.filter(
    (a) => !["LICENSED", "REFUSED", "REVOKED", "WITHDRAWN"].includes(a.status)
  );
  const completed = applications.filter((a) =>
    ["LICENSED", "REFUSED", "REVOKED", "WITHDRAWN"].includes(a.status)
  );

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-bold">Welcome, {session.name.split(" ")[0]}</h1>
          <p className="text-slate-600 mt-1">
            Track your child care license applications and submit new ones.
          </p>
        </div>
        <Link href="/applicant/apply" className="btn-accent">
          <FilePlus className="h-4 w-4" />
          New application
        </Link>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-3 gap-4">
        <Kpi label="In progress" value={inProgress.length} tone="info" />
        <Kpi
          label="Active licenses"
          value={completed.filter((a) => a.status === "LICENSED").length}
          tone="success"
        />
        <Kpi
          label="Total applications"
          value={applications.length}
          tone="neutral"
        />
      </div>

      {/* In progress */}
      <section>
        <h2 className="text-lg font-bold mb-3">In progress</h2>
        {inProgress.length === 0 ? (
          applications.length === 0 ? (
            // First-time applicant: friendly onboarding card with the three steps
            <div className="card overflow-hidden">
              <div className="card-body bg-gradient-to-br from-sky-50 to-white border-b border-slate-100">
                <h3 className="text-xl font-bold text-navy-900">Ready to open a child care program?</h3>
                <p className="text-sm text-slate-700 mt-1 max-w-2xl">
                  Aegis walks you through the whole journey — application, document checklist,
                  inspection, and license issuance — in one place.
                </p>
                <Link href="/applicant/apply" className="btn-accent mt-4">
                  <FilePlus className="h-4 w-4" /> Start your application
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-px bg-slate-100">
                <Step icon={<FileText className="h-5 w-5" />} title="1 · Apply" body="Fill in the multi-step form. Auto-saves as you type." />
                <Step icon={<ClipboardCheck className="h-5 w-5" />} title="2 · Inspect" body="A state inspector visits, records the outcome." />
                <Step icon={<ScrollText className="h-5 w-5" />} title="3 · License" body="Pay the fee, your license is issued and posted." />
              </div>
            </div>
          ) : (
            <div className="card card-body text-sm text-slate-500">
              You have no applications in progress.{" "}
              <Link href="/applicant/apply" className="text-navy-900 font-semibold hover:underline">
                Start another application →
              </Link>
            </div>
          )
        ) : (
          <div className="card overflow-hidden">
            <table className="table">
              <thead>
                <tr>
                  <th>Center / Home name</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Last update</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {inProgress.map((a) => (
                  <tr key={a.id}>
                    <td className="font-medium text-navy-900">{a.centerName || "(untitled)"}</td>
                    <td>{a.licenseType}</td>
                    <td><StatusBadge status={a.status} /></td>
                    <td className="text-slate-500">{fmtRelative(a.updatedAt)}</td>
                    <td className="text-right">
                      <Link
                        href={`/applicant/applications/${a.id}`}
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
        )}
      </section>

      {/* Completed */}
      {completed.length > 0 && (
        <section>
          <h2 className="text-lg font-bold mb-3">Completed</h2>
          <div className="card overflow-hidden">
            <table className="table">
              <thead>
                <tr>
                  <th>Facility</th>
                  <th>Type</th>
                  <th>Outcome</th>
                  <th>License #</th>
                  <th>Issued</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {completed.map((a) => (
                  <tr key={a.id}>
                    <td className="font-medium text-navy-900">{a.centerName}</td>
                    <td>{a.licenseType}</td>
                    <td><StatusBadge status={a.status} /></td>
                    <td className="font-mono text-xs">{a.license?.licenseNumber || "—"}</td>
                    <td className="text-slate-500">{fmtDate(a.license?.issuedAt)}</td>
                    <td className="text-right">
                      <Link
                        href={`/applicant/applications/${a.id}`}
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

function Step({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div className="bg-white p-4">
      <div className="text-slate-700">{icon}</div>
      <div className="font-semibold text-navy-900 mt-2">{title}</div>
      <div className="text-xs text-slate-600 mt-1">{body}</div>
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
  tone: "info" | "success" | "neutral";
}) {
  const colors = {
    info: "text-sky-700 bg-sky-50 border-sky-200",
    success: "text-emerald-700 bg-emerald-50 border-emerald-200",
    neutral: "text-slate-700 bg-white border-slate-200",
  };
  return (
    <div className={`rounded-lg border p-4 ${colors[tone]}`}>
      <div className="text-xs uppercase tracking-wider font-semibold opacity-80">{label}</div>
      <div className="text-3xl font-bold mt-1">{value}</div>
    </div>
  );
}
