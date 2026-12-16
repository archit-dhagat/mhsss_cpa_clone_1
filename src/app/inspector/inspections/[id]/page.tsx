import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ChevronLeft,
  Building2,
  Phone,
  Mail,
  MapPin,
  ClipboardCheck,
  Users,
  Clock,
  CalendarDays,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { InspectorActions } from "./InspectorActions";
import { FindingsForm } from "./FindingsForm";

export const dynamic = "force-dynamic";

export default async function InspectorInspectionDetail({
  params,
}: {
  params: { id: string };
}) {
  const session = (await getSession())!;
  const insp = await prisma.inspection.findUnique({
    where: { id: params.id },
    include: {
      application: {
        include: {
          applicant: { select: { name: true, email: true } },
          documents: { orderBy: { uploadedAt: "asc" } },
        },
      },
      findings: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!insp) notFound();
  // Inspectors only see their own; admins see all
  if (session.role !== "ADMIN" && insp.inspectorId !== session.userId) {
    redirect("/inspector");
  }

  const isComplete = !!insp.completedAt;
  const app = insp.application;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/inspector" className="text-sm text-navy-700 hover:underline">
          <ChevronLeft className="inline h-3 w-3" /> My queue
        </Link>
        <div className="mt-2 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <ClipboardCheck className="h-7 w-7 text-accent-500" /> {app.centerName}
            </h1>
            <p className="text-slate-600 mt-1 flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <Building2 className="h-4 w-4 text-slate-400" /> {app.licenseType}
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-4 w-4 text-slate-400" /> {app.city}, {app.state} {app.zip}
              </span>
            </p>
          </div>
          <div className="text-right">
            <GenericBadge
              tone={
                isComplete && insp.outcome === "PASSED"
                  ? "success"
                  : isComplete && insp.outcome === "PASSED_WITH_DEFICIENCIES"
                  ? "warn"
                  : isComplete
                  ? "danger"
                  : "info"
              }
            >
              {isComplete ? (insp.outcome ?? "Complete") : "Scheduled"}
            </GenericBadge>
            <div className="text-xs text-slate-500 mt-1">
              {isComplete
                ? `Completed ${fmtDateTime(insp.completedAt)}`
                : `Scheduled ${fmtDateTime(insp.scheduledFor)}`}
            </div>
          </div>
        </div>
      </div>

      {/* Site facts */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Facts label="Capacity" icon={<Users className="h-4 w-4" />} value={`${app.proposedCapacity}`} />
        <Facts label="Ages" icon={<Users className="h-4 w-4" />} value={app.proposedAges} />
        <Facts label="Hours" icon={<Clock className="h-4 w-4" />} value={app.hoursOfOperation ?? "—"} />
        <Facts label="Days" icon={<CalendarDays className="h-4 w-4" />} value={app.daysOfOperation ?? "—"} />
      </div>

      {/* Contact */}
      <div className="card card-body">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Contact
        </div>
        <div className="mt-2 grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
          <div>
            <div className="text-slate-500">Applicant</div>
            <div className="font-semibold">{app.applicant.name}</div>
          </div>
          <div className="inline-flex items-center gap-1">
            <Phone className="h-4 w-4 text-slate-400" /> {app.contactPhone ?? "—"}
          </div>
          <div className="inline-flex items-center gap-1">
            <Mail className="h-4 w-4 text-slate-400" /> {app.contactEmail ?? "—"}
          </div>
        </div>
      </div>

      {/* Two-column work area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left 2/3 — outcome + findings */}
        <div className="lg:col-span-2 space-y-4">
          {!isComplete ? (
            <>
              <FindingsForm inspectionId={insp.id} existing={insp.findings} />
              <InspectorActions inspectionId={insp.id} hasFindings={insp.findings.length > 0} />
            </>
          ) : (
            <div className="space-y-4">
              <div className="card card-body">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Outcome
                </div>
                <div className="mt-1 text-xl font-bold text-navy-900">
                  {(insp.outcome ?? "—").replace(/_/g, " ")}
                </div>
                {insp.notes && (
                  <div className="mt-3 text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded px-3 py-2 whitespace-pre-wrap">
                    {insp.notes}
                  </div>
                )}
              </div>
              {insp.findings.length > 0 && (
                <div className="card overflow-hidden">
                  <div className="card-header">
                    <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Findings recorded
                    </div>
                  </div>
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Rule</th>
                        <th>Description</th>
                        <th>Severity</th>
                        <th>Correctable</th>
                      </tr>
                    </thead>
                    <tbody>
                      {insp.findings.map((f) => (
                        <tr key={f.id}>
                          <td className="font-mono text-xs">{f.indicatorCode}</td>
                          <td className="text-sm">{f.description}</td>
                          <td>
                            <GenericBadge
                              tone={
                                f.severity === "A" ? "danger" : f.severity === "B" ? "warn" : "info"
                              }
                            >
                              Class {f.severity}
                            </GenericBadge>
                          </td>
                          <td className="text-xs">{f.correctable ? "Yes" : "No"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right 1/3 — documents on file + history */}
        <aside className="space-y-4">
          <div className="card card-body">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Documents on file
            </div>
            <ul className="text-sm space-y-1">
              {app.documents.length === 0 && (
                <li className="text-slate-500 italic">No documents attached.</li>
              )}
              {app.documents.slice(0, 12).map((d) => (
                <li key={d.id} className="flex justify-between gap-2">
                  <span className="truncate">{d.kind.replace(/_/g, " ")}</span>
                  <GenericBadge
                    tone={d.status === "ACCEPTED" ? "success" : d.status === "REJECTED" ? "danger" : "neutral"}
                  >
                    {d.status}
                  </GenericBadge>
                </li>
              ))}
              {app.documents.length > 12 && (
                <li className="text-slate-500 italic">+{app.documents.length - 12} more</li>
              )}
            </ul>
          </div>
          <div className="card card-body">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Pre-inspection checklist
            </div>
            <ul className="text-sm space-y-1">
              <li>✓ Confirm capacity & age groups match what&apos;s posted</li>
              <li>✓ Inspect kitchen, sleeping room, and outdoor area</li>
              <li>✓ Verify staff certifications (CPR, First Aid)</li>
              <li>✓ Review emergency exits & drill records</li>
              <li>✓ Photograph any cited conditions for findings</li>
            </ul>
          </div>
          <div className="card card-body">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              History
            </div>
            <div className="text-xs text-slate-700 space-y-1">
              <div>
                <span className="text-slate-500">Submitted</span>{" "}
                <span className="font-semibold">{fmtDate(app.submittedAt)}</span>
              </div>
              <div>
                <span className="text-slate-500">Approved</span>{" "}
                <span className="font-semibold">{fmtDate(app.decidedAt)}</span>
              </div>
              <div>
                <span className="text-slate-500">Inspection scheduled</span>{" "}
                <span className="font-semibold">{fmtDateTime(insp.scheduledFor)}</span>
              </div>
              {insp.completedAt && (
                <div>
                  <span className="text-slate-500">Inspection completed</span>{" "}
                  <span className="font-semibold">{fmtDateTime(insp.completedAt)}</span>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Facts({
  label,
  icon,
  value,
}: {
  label: string;
  icon: React.ReactNode;
  value: string;
}) {
  return (
    <div className="card card-body">
      <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold inline-flex items-center gap-1">
        {icon} {label}
      </div>
      <div className="font-bold text-navy-900 mt-1 truncate" title={value}>
        {value}
      </div>
    </div>
  );
}
