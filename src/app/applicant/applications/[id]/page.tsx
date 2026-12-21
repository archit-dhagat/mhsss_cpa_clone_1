import { notFound } from "next/navigation";
import Link from "next/link";
import { CalendarClock, ChevronLeft, ClipboardCheck, CreditCard, ListChecks, MapPin, Printer, ScrollText, ShieldCheck, Users } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { StatusBadge } from "@/components/StatusBadge";
import { ProgressTrack } from "@/components/ProgressTrack";
import { Timeline } from "@/components/Timeline";
import { DocumentChecklist } from "@/components/DocumentChecklist";
import { Badge } from "@/components/ui/badge";
import { InfoTip } from "@/components/ui/InfoTip";
import { Button } from "@/components/ui/button";
import { fmtDate, fmtDateTime, fmtMoney } from "@/lib/format";
import { getLicenceFee } from "@/lib/config";
import { feePaidOn, feeState } from "@/lib/licensing";
import { requiredDocs, type LicenseType } from "@/lib/documents";
import { licenceTypeLabel } from "@/lib/guyana";
import { humanStatus } from "@/lib/statuses";
import { SubmitButton } from "./SubmitButton";

export const dynamic = "force-dynamic";

const AGENCY_LABEL: Record<string, string> = {
  FIRE_SERVICE: "Guyana Fire Service",
  PUBLIC_HEALTH: "Public health",
  BUILDING: "Building approval",
};

const CHECK_TONE: Record<string, "success" | "danger" | "info"> = {
  PASSED: "success",
  FAILED: "danger",
  PENDING: "info",
};

const OPERATOR_LABEL: Record<string, string> = {
  INDIVIDUAL: "Individual",
  BUSINESS: "Business",
  ORGANISATION: "Church, NGO or community group",
};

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
      region: true,
      inspections: { orderBy: { scheduledFor: "desc" } },
      externalChecks: { orderBy: { agency: "asc" } },
      license: true,
    },
  });
  if (!app) notFound();

  const required = requiredDocs(app.licenseType as LicenseType);
  const addedKinds = new Set(
    app.documents.filter((d) => d.status === "PENDING" || d.status === "ACCEPTED").map((d) => d.kind)
  );
  const addedCount = required.filter((r) => addedKinds.has(r.code)).length;
  const requiredMet = addedCount === required.length;
  const canSubmit = app.status === "DRAFT" || app.status === "DOCS_REQUESTED";
  // The officer's latest "Request documents" note, and whether a file has been added since.
  const docsRequest = app.status === "DOCS_REQUESTED" ? app.events.find((e) => e.toStatus === "DOCS_REQUESTED") : undefined;
  const docsRequestNote = app.status === "DOCS_REQUESTED" ? docsRequest?.note ?? app.reviewerNotes : null;
  const uploadedSinceRequest =
    !docsRequest || app.documents.some((d) => d.status !== "REJECTED" && d.uploadedAt > docsRequest.createdAt);
  // ILLUSTRATIVE: the licence fee amount is not published (see CONFIG_DEFAULTS.FEE).
  const fee = app.license?.feeAmount ?? app.feeAmount ?? (await getLicenceFee(app.licenseType));
  const nextAssessment = app.inspections.find((i) => !i.completedAt);
  const lastAssessment = app.inspections.find((i) => i.completedAt);
  const feeNow = feeState({ ...app, latestOutcome: lastAssessment?.outcome ?? null });
  const paidOn = feePaidOn(app);
  const payHref = `/applicant/applications/${app.id}/pay`;
  const lic = app.license;
  const licRevoked = lic?.status === "REVOKED";

  return (
    <div className="space-y-6">
      <Link
        href="/applicant"
        className="-ml-2 inline-flex min-h-[3rem] items-center gap-1 rounded-md px-2 text-base font-medium text-brand-700 hover:underline"
      >
        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        Dashboard
      </Link>

      {/* Header */}
      <div className="card">
        <div className="p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-display-sm">{app.centerName}</h1>
            <StatusBadge status={app.status} />
          </div>
          {app.caseNumber && (
            <p className="mt-1 font-mono text-base text-muted">
              <span className="sr-only">Case number </span>
              {app.caseNumber}
            </p>
          )}
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-base text-muted">
            <span>{licenceTypeLabel(app.licenseType)}</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              {app.addressLine1}, {app.city}
              {app.region ? `, Region ${app.region.number}` : ""}
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="h-4 w-4" aria-hidden="true" />
              {app.proposedCapacity} children
            </span>
          </p>
          <div className="mt-6">
            <ProgressTrack
              status={app.status}
              fromStatus={app.events.find((e) => e.toStatus === app.status)?.fromStatus}
            />
          </div>
        </div>
      </div>

      <StatusBanner
        status={app.status}
        assessmentAt={nextAssessment?.scheduledFor ?? null}
        note={docsRequestNote}
        feeDue={feeNow === "DUE"}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          {app.status === "COMPLIANCE_NOTICE" && <ComplianceNoticeCard />}

          {/* Licence */}
          {lic && (
            <section aria-labelledby="licence-heading" className="card">
              <h2 id="licence-heading" className="card-header flex items-center gap-2 text-lg font-semibold">
                <ScrollText className="h-5 w-5 text-brand-700" aria-hidden="true" />
                Licence
              </h2>
              <dl className="grid grid-cols-1 gap-x-8 gap-y-4 p-5 sm:grid-cols-2 sm:p-6">
                <Item label="Licence number" value={<span className="font-mono">{lic.licenseNumber}</span>} />
                <Item label="Status" value={lic.provisional ? "Provisional" : humanStatus(lic.status)} />
                <Item label="Issued" value={fmtDate(lic.issuedAt)} />
                <Item label="Expires" value={licRevoked ? "—" : fmtDate(lic.expiresAt)} />
                <Item
                  label="Licence fee"
                  info="Demo amount. The real fee is set by the CPA."
                  value={
                    <span className="inline-flex flex-wrap items-center gap-2">
                      {fmtMoney(fee)}
                      {paidOn ? (
                        <Badge tone="success" dot>
                          Paid {fmtDate(paidOn)}
                        </Badge>
                      ) : licRevoked ? (
                        <span className="font-normal text-muted">Not due</span>
                      ) : (
                        <Badge tone="warn" dot>
                          Unpaid
                        </Badge>
                      )}
                    </span>
                  }
                />
              </dl>
              {feeNow === "DUE" && (
                <div className="card-footer">
                  <PayFeeLink href={payHref} />
                </div>
              )}
            </section>
          )}

          {/* Licence fee, before a licence exists */}
          {!lic && (feeNow === "DUE" || feeNow === "PAID") && (
            <section aria-labelledby="fee-heading" className="card">
              <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div>
                  <h2 id="fee-heading" className="flex items-center gap-1 text-lg font-semibold text-foreground">
                    Licence fee
                    <InfoTip label="About: Licence fee">Demo amount. The real fee is set by the CPA.</InfoTip>
                  </h2>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-base font-medium text-foreground">
                    {fmtMoney(fee)}
                    {paidOn ? (
                      <Badge tone="success" dot>
                        Paid on {fmtDate(paidOn)}
                      </Badge>
                    ) : (
                      <Badge tone="warn" dot>
                        Due
                      </Badge>
                    )}
                  </p>
                </div>
                {feeNow === "DUE" && <PayFeeLink href={payHref} />}
              </div>
            </section>
          )}

          {/* Submit */}
          {canSubmit && (
            <section aria-labelledby="submit-heading" className="card">
              <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div>
                  <h2 id="submit-heading" className="text-lg font-semibold text-foreground">
                    {app.status === "DOCS_REQUESTED" ? "Send back to the CPA" : "Ready to submit?"}
                  </h2>
                  <p className="mt-1 text-base text-muted">
                    {addedCount} of {required.length} required documents added
                  </p>
                  {!uploadedSinceRequest && (
                    <p className="mt-1 text-base text-muted">Upload the requested document to resubmit.</p>
                  )}
                </div>
                <SubmitButton
                  applicationId={app.id}
                  disabled={!requiredMet || !uploadedSinceRequest}
                  label={app.status === "DOCS_REQUESTED" ? "Resubmit" : "Submit application"}
                />
              </div>
            </section>
          )}

          {/* Checks */}
          {app.externalChecks.length > 0 && (
            <section aria-labelledby="checks-heading" className="card">
              <h2 id="checks-heading" className="card-header flex items-center gap-2 text-lg font-semibold">
                <ShieldCheck className="h-5 w-5 text-brand-700" aria-hidden="true" />
                Checks
              </h2>
              <ul className="divide-y divide-line">
                {app.externalChecks.map((c) => (
                  <li key={c.id} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                    <div className="min-w-0">
                      <p className="text-base font-medium text-foreground">{AGENCY_LABEL[c.agency] ?? humanStatus(c.agency)}</p>
                      <p className="text-sm text-muted">
                        {c.completedAt ? fmtDate(c.completedAt) : `Requested ${fmtDate(c.requestedAt)}`}
                        {c.reference ? <span className="font-mono"> · {c.reference}</span> : null}
                      </p>
                    </div>
                    <Badge tone={CHECK_TONE[c.status] ?? "neutral"} dot>
                      {humanStatus(c.status)}
                    </Badge>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Assessment */}
          {(nextAssessment || lastAssessment) && (
            <section aria-labelledby="assessment-heading" className="card">
              <h2 id="assessment-heading" className="card-header flex items-center gap-2 text-lg font-semibold">
                <ClipboardCheck className="h-5 w-5 text-brand-700" aria-hidden="true" />
                Assessment
              </h2>
              <dl className="grid grid-cols-1 gap-x-8 gap-y-4 p-5 sm:grid-cols-2 sm:p-6">
                {nextAssessment && <Item label="Scheduled for" value={fmtDateTime(nextAssessment.scheduledFor)} />}
                {lastAssessment && (
                  <>
                    <Item label="Assessed on" value={fmtDate(lastAssessment.completedAt)} />
                    <Item
                      label="Outcome"
                      value={
                        <Badge
                          tone={
                            lastAssessment.outcome === "PASSED"
                              ? "success"
                              : lastAssessment.outcome === "FAILED"
                              ? "danger"
                              : "warn"
                          }
                          dot
                        >
                          {humanStatus(lastAssessment.outcome)}
                        </Badge>
                      }
                    />
                  </>
                )}
              </dl>
            </section>
          )}

          <section aria-labelledby="docs-heading">
            <h2 id="docs-heading" className="mb-3 text-xl font-semibold text-foreground">
              Documents
            </h2>
            <DocumentChecklist
              applicationId={app.id}
              licenseType={app.licenseType as LicenseType}
              documents={app.documents}
              readOnly={!canSubmit && app.status !== "COMPLIANCE_NOTICE"}
            />
          </section>
        </div>

        <aside className="min-w-0 space-y-6">
          <section aria-labelledby="details-heading" className="card">
            <h2 id="details-heading" className="card-header text-lg font-semibold">
              Details
            </h2>
            <dl className="space-y-3 p-5 text-base sm:p-6">
              <Detail label="Case number" value={<span className="font-mono">{app.caseNumber ?? "—"}</span>} />
              <Detail label="Region" value={app.region ? `Region ${app.region.number} · ${app.region.name}` : "—"} />
              <Detail label="Age groups" value={app.proposedAges || "—"} />
              <Detail label="Days" value={app.daysOfOperation || "—"} />
              <Detail label="Hours" value={app.hoursOfOperation || "—"} />
              <Detail label="Operator" value={OPERATOR_LABEL[app.ownershipType ?? ""] ?? (app.ownershipType || "—")} />
              <Detail label="Phone" value={app.contactPhone || "—"} />
              {app.contactEmail && <Detail label="Email" value={app.contactEmail} />}
              <Detail label="Submitted" value={fmtDate(app.submittedAt)} />
            </dl>
          </section>

          <section aria-labelledby="activity-heading" className="card">
            <h2 id="activity-heading" className="card-header text-lg font-semibold">
              Activity
            </h2>
            <div className="p-5 sm:p-6">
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
          </section>
        </aside>
      </div>
    </div>
  );
}

function StatusBanner({
  status,
  assessmentAt,
  note,
  feeDue,
}: {
  status: string;
  assessmentAt: Date | null;
  note?: string | null;
  feeDue?: boolean;
}) {
  const map: Record<string, { tone: "info" | "warn" | "success" | "danger"; text: string }> = {
    SUBMITTED: { tone: "info", text: "Submitted. The CPA will review your application." },
    UNDER_REVIEW: { tone: "info", text: "A CPA licensing officer is reviewing your application." },
    DOCS_REQUESTED: { tone: "warn", text: "The CPA has asked for documents. Add them below, then resubmit." },
    EXTERNAL_CHECKS: { tone: "info", text: "Waiting for Fire Service and public health checks." },
    REGISTERED: { tone: "info", text: "Registered. The CPA will schedule your assessment." },
    ASSESSMENT_SCHEDULED: {
      tone: "info",
      text: assessmentAt ? `Assessment scheduled for ${fmtDateTime(assessmentAt)}.` : "Assessment scheduled.",
    },
    ASSESSMENT_COMPLETE: {
      tone: "success",
      text: feeDue
        ? "Assessment complete. Pay the licence fee so the CPA can issue your licence."
        : "Assessment complete. The CPA is making a licence decision.",
    },
    COMPLIANCE_NOTICE: { tone: "warn", text: "Compliance notice issued. The CPA will contact you about the items to correct before re-assessment." },
    LICENSED: { tone: "success", text: "Licence issued." },
    PROVISIONAL: { tone: "warn", text: "Provisional licence issued." },
    REFUSED: { tone: "danger", text: "The application was refused." },
    REVOKED: { tone: "danger", text: "The licence was revoked." },
  };
  const b = map[status];
  if (!b) return null;
  const styles = {
    info: "border-info-200 bg-info-50 text-info-700",
    warn: "border-warning-200 bg-warning-50 text-warning-700",
    success: "border-success-200 bg-success-50 text-success-700",
    danger: "border-danger-200 bg-danger-50 text-danger-700",
  }[b.tone];
  return (
    <div role="status" className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-base font-medium ${styles}`}>
      <CalendarClock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0">
        <p>{b.text}</p>
        {note && (
          <p className="mt-1 break-words font-normal">
            <span className="font-medium">What is needed:</span> {note}
          </p>
        )}
      </div>
    </div>
  );
}

/** What the compliance notice will show in the portal. Not built yet, so each row reads "Coming soon". */
function ComplianceNoticeCard() {
  const rows = [
    { icon: ListChecks, label: "Items to correct" },
    { icon: CalendarClock, label: "Correct by" },
    { icon: Printer, label: "Printable notice" },
  ];
  return (
    <section aria-labelledby="notice-heading" className="card" data-testid="compliance-notice-card">
      <h2 id="notice-heading" className="card-header flex items-center gap-2 text-lg font-semibold">
        <ClipboardCheck className="h-5 w-5 text-brand-700" aria-hidden="true" />
        Compliance notice
      </h2>
      <ul className="divide-y divide-line">
        {rows.map(({ icon: Icon, label }) => (
          <li key={label} className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6">
            <span className="flex items-center gap-3 text-base font-medium text-foreground">
              <Icon className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
              {label}
            </span>
            <span className="shrink-0 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-800">Coming soon</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function PayFeeLink({ href }: { href: string }) {
  return (
    <Button asChild className="w-full sm:w-auto">
      <Link href={href} data-testid="pay-licence-fee">
        <CreditCard aria-hidden="true" />
        Pay licence fee
      </Link>
    </Button>
  );
}

function Item({ label, value, info }: { label: string; value: React.ReactNode; info?: string }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1 text-sm font-medium text-muted">
        {label}
        {info && <InfoTip label={`About: ${label}`}>{info}</InfoTip>}
      </dt>
      <dd className="mt-0.5 text-base font-medium text-foreground">{value}</dd>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3 border-b border-line pb-3 last:border-0 last:pb-0">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="min-w-0 break-words text-right font-medium text-foreground">{value}</dd>
    </div>
  );
}
