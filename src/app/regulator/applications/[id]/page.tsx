import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { applicationScope } from "@/lib/scope";
import { licenceTypeLabel } from "@/lib/guyana";
import { StatusBadge } from "@/components/StatusBadge";
import { ProgressTrack } from "@/components/ProgressTrack";
import { Timeline } from "@/components/Timeline";
import { fmtDate, fmtDateTime, fmtMoney, calcLicenseFee } from "@/lib/format";
import { ReviewerActions } from "./ReviewerActions";
import { DocumentReviewList } from "./DocumentReviewList";
import { type LicenseType } from "@/lib/documents";

export default async function RegulatorApplicationDetail({
  params,
}: {
  params: { id: string };
}) {
  const session = (await getSession())!;
  const app = await prisma.application.findFirst({
    where: { id: params.id, ...applicationScope(session) },
    include: {
      applicant: true,
      reviewer: { select: { name: true, email: true } },
      documents: { orderBy: { uploadedAt: "asc" } },
      events: {
        orderBy: { createdAt: "desc" },
        take: 50,
        include: { actor: { select: { name: true, role: true } } },
      },
      inspections: {
        orderBy: { scheduledFor: "desc" },
        include: {
          inspector: { select: { name: true } },
          findings: true,
        },
      },
      license: true,
    },
  });
  if (!app) notFound();

  const fee = calcLicenseFee(app.licenseType as LicenseType, app.proposedCapacity);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/regulator/applications"
          className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-navy-900"
        >
          <ChevronLeft className="h-4 w-4" /> Back to applications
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
              <div className="text-sm text-slate-600">
                {licenceTypeLabel(app.licenseType)} ·{" "}
                {app.addressLine1}, {app.city}, {app.state} {app.zip} · {app.county} County
              </div>
              <div className="text-sm text-slate-600 mt-1">
                Applicant: <strong>{app.applicant.name}</strong> ({app.applicant.email})
                {app.contactPhone ? ` · ${app.contactPhone}` : ""}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs uppercase tracking-wider text-slate-500">License fee</div>
              <div className="text-2xl font-bold text-navy-900">{fmtMoney(fee)}</div>
              <div className="text-xs text-slate-500">{app.licenseType} · capacity {app.proposedCapacity}</div>
            </div>
          </div>

          <div className="mt-6">
            <ProgressTrack status={app.status} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-6">
          {/* Reviewer actions */}
          <ReviewerActions
            applicationId={app.id}
            currentStatus={app.status}
            licenseType={app.licenseType as LicenseType}
            proposedCapacity={app.proposedCapacity}
            facilityId={app.facilityId}
            applicantId={app.applicantId}
            existingInspections={app.inspections.map((i) => ({
              id: i.id,
              scheduledFor: i.scheduledFor.toISOString(),
              completedAt: i.completedAt?.toISOString() ?? null,
              outcome: i.outcome,
              inspectorName: i.inspector?.name ?? null,
            }))}
          />

          {/* Documents */}
          <section>
            <h2 className="text-lg font-bold mb-3">Documents</h2>
            <DocumentReviewList
              applicationId={app.id}
              licenseType={app.licenseType as LicenseType}
              documents={app.documents}
            />
          </section>

          {/* Application detail */}
          <section className="card">
            <div className="card-header"><h3 className="font-bold">Application detail</h3></div>
            <div className="card-body grid grid-cols-2 gap-4 text-sm">
              <Pair label="Ownership" v={app.ownershipType ?? "—"} />
              <Pair label="Capacity" v={String(app.proposedCapacity)} />
              <Pair label="Ages" v={app.proposedAges} />
              <Pair label="Days" v={app.daysOfOperation ?? "—"} />
              <Pair label="Hours" v={app.hoursOfOperation ?? "—"} />
              <Pair label="Submitted" v={fmtDateTime(app.submittedAt)} />
              {app.license && (
                <>
                  <Pair label="License #" v={app.license.licenseNumber} />
                  <Pair label="Issued" v={fmtDate(app.license.issuedAt)} />
                  <Pair label="Expires" v={fmtDate(app.license.expiresAt)} />
                  <Pair
                    label="Fee paid"
                    v={app.license.feePaidAt ? fmtDate(app.license.feePaidAt) : "Pending"}
                  />
                </>
              )}
            </div>
          </section>
        </div>

        {/* Right rail */}
        <aside className="space-y-6">
          <div className="card">
            <div className="card-header"><h3 className="font-bold">Activity</h3></div>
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

function Pair({ label, v }: { label: string; v: string }) {
  return (
    <div className="border-b border-slate-100 pb-2 last:border-0">
      <dt className="text-xs uppercase tracking-wider text-slate-500 font-semibold">{label}</dt>
      <dd className="mt-0.5 text-slate-800">{v}</dd>
    </div>
  );
}
