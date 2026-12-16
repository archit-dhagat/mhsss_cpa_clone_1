import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, MapPin, Building, Phone, Mail, Calendar, FileText } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { StatusBadge } from "@/components/StatusBadge";
import { ProgressTrack } from "@/components/ProgressTrack";
import { Timeline } from "@/components/Timeline";
import { DocumentChecklist } from "@/components/DocumentChecklist";
import { fmtDate, fmtDateTime, fmtMoney, calcLicenseFee } from "@/lib/format";
import { requiredDocs, type LicenseType } from "@/lib/documents";
import { SubmitButton } from "./SubmitButton";
import { PayFeeButton } from "./PayFeeButton";

export default async function ApplicationDetail({ params }: { params: { id: string } }) {
  const session = (await getSession())!;
  const app = await prisma.application.findFirst({
    where: { id: params.id, applicantId: session.userId },
    include: {
      documents: { orderBy: { uploadedAt: "desc" } },
      events: {
        orderBy: { createdAt: "desc" },
        take: 50,
        include: { actor: { select: { name: true, role: true } } },
      },
      reviewer: { select: { name: true, email: true } },
      inspections: { orderBy: { scheduledFor: "desc" } },
      license: true,
    },
  });
  if (!app) notFound();

  const required = requiredDocs(app.licenseType as LicenseType);
  const acceptedKinds = new Set(
    app.documents.filter((d) => d.status === "ACCEPTED").map((d) => d.kind)
  );
  const pendingKinds = new Set(
    app.documents
      .filter((d) => d.status === "PENDING" || d.status === "ACCEPTED")
      .map((d) => d.kind)
  );
  const requiredMet = required.every((r) => pendingKinds.has(r.code));

  const fee = calcLicenseFee(app.licenseType as LicenseType, app.proposedCapacity);
  const canSubmit = app.status === "DRAFT" || app.status === "DOCS_REQUESTED";

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/applicant"
          className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-navy-900"
        >
          <ChevronLeft className="h-4 w-4" /> Back to dashboard
        </Link>
      </div>

      {/* Header */}
      <div className="card">
        <div className="card-body">
          <div className="flex items-start justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h1 className="text-2xl font-bold">{app.centerName}</h1>
                <StatusBadge status={app.status} />
              </div>
              <div className="text-sm text-slate-600 flex items-center gap-4 flex-wrap">
                <span className="inline-flex items-center gap-1">
                  <Building className="h-3.5 w-3.5" />
                  {app.licenseType === "CCLC"
                    ? "Child Care Learning Center"
                    : "Family Child Care Learning Home"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {app.addressLine1}, {app.city}, {app.state} {app.zip}
                </span>
                <span>Capacity: {app.proposedCapacity}</span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs uppercase tracking-wider text-slate-500">License fee</div>
              <div className="text-2xl font-bold text-navy-900">{fmtMoney(fee)}</div>
              <div className="text-xs text-slate-500">{app.licenseType} · annual</div>
            </div>
          </div>

          <div className="mt-6">
            <ProgressTrack status={app.status} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Left: docs + actions */}
        <div className="col-span-2 space-y-6">
          {/* Action banner */}
          {app.status === "DOCS_REQUESTED" && (
            <ActionBanner
              tone="warn"
              title="Documents requested"
              body="Your reviewer has flagged some items. Please address them and re-submit."
            />
          )}
          {app.status === "INSPECTION_SCHEDULED" && app.inspections[0] && (
            <ActionBanner
              tone="info"
              title="Inspection scheduled"
              body={`Your pre-licensure inspection is scheduled for ${fmtDateTime(
                app.inspections[0].scheduledFor
              )}. Please prepare your facility.`}
            />
          )}
          {app.status === "INSPECTION_COMPLETE" && (
            <ActionBanner
              tone="success"
              title="Inspection complete"
              body="Your inspection is complete. The reviewer is finalizing your license decision."
            />
          )}
          {app.status === "LICENSE_ISSUED" && app.license && (
            <ActionBanner
              tone="success"
              title={`License issued — #${app.license.licenseNumber}`}
              body={`Congratulations. Your license is valid through ${fmtDate(
                app.license.expiresAt
              )}.`}
              extra={
                !app.license.feePaidAt && (
                  <PayFeeButton applicationId={app.id} amount={app.license.feeAmount} />
                )
              }
            />
          )}

          {/* Submission section */}
          {canSubmit && (
            <div className="card">
              <div className="card-body">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-bold">Ready to submit?</h3>
                    <p className="text-sm text-slate-600 mt-1">
                      You've uploaded{" "}
                      <strong>
                        {required.filter((r) => pendingKinds.has(r.code)).length} of{" "}
                        {required.length}
                      </strong>{" "}
                      required documents. All required items must be uploaded before submission.
                    </p>
                  </div>
                  <SubmitButton
                    applicationId={app.id}
                    disabled={!requiredMet}
                    label={
                      app.status === "DOCS_REQUESTED" ? "Resubmit for review" : "Submit application"
                    }
                  />
                </div>
              </div>
            </div>
          )}

          <div>
            <h2 className="text-lg font-bold mb-3">Document checklist</h2>
            <DocumentChecklist
              applicationId={app.id}
              licenseType={app.licenseType as LicenseType}
              documents={app.documents}
              readOnly={!canSubmit && app.status !== "PLAN_OF_CORRECTION"}
            />
          </div>
        </div>

        {/* Right: details + timeline */}
        <aside className="space-y-6">
          <div className="card">
            <div className="card-header">
              <h3 className="font-bold">Details</h3>
            </div>
            <div className="card-body space-y-3 text-sm">
              <Detail label="Application ID" value={app.id.slice(-10).toUpperCase()} />
              <Detail label="License type" value={app.licenseType} />
              <Detail label="Capacity" value={String(app.proposedCapacity)} />
              <Detail label="Ages served" value={app.proposedAges} />
              <Detail label="Days" value={app.daysOfOperation || "—"} />
              <Detail label="Hours" value={app.hoursOfOperation || "—"} />
              <Detail label="Submitted" value={fmtDateTime(app.submittedAt)} />
              {app.reviewer && (
                <Detail label="Reviewer" value={app.reviewer.name} />
              )}
              {app.contactPhone && <Detail label="Phone" value={app.contactPhone} icon={<Phone className="h-3 w-3" />} />}
              {app.contactEmail && <Detail label="Email" value={app.contactEmail} icon={<Mail className="h-3 w-3" />} />}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="font-bold">Activity</h3>
            </div>
            <div className="card-body">
              <Timeline
                events={app.events.map((e) => ({
                  id: e.id,
                  eventType: e.eventType,
                  fromStatus: e.fromStatus,
                  toStatus: e.toStatus,
                  note: e.note,
                  actorName: e.actor?.name ?? null,
                  createdAt: e.createdAt,
                }))}
              />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Detail({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex justify-between gap-2 border-b border-slate-100 pb-2 last:border-0">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-medium text-slate-800 text-right inline-flex items-center gap-1">
        {icon}
        {value}
      </dd>
    </div>
  );
}

function ActionBanner({
  tone,
  title,
  body,
  extra,
}: {
  tone: "info" | "warn" | "success";
  title: string;
  body: string;
  extra?: React.ReactNode;
}) {
  const styles = {
    info: "bg-sky-50 border-sky-200 text-sky-900",
    warn: "bg-amber-50 border-amber-200 text-amber-900",
    success: "bg-emerald-50 border-emerald-200 text-emerald-900",
  }[tone];
  return (
    <div className={`rounded-lg border p-4 ${styles}`}>
      <div className="font-bold">{title}</div>
      <div className="text-sm mt-1">{body}</div>
      {extra && <div className="mt-3">{extra}</div>}
    </div>
  );
}
