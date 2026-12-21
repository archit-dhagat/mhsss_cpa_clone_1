import { pageSession } from "@/app/regulator/_lib/session";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, Flame, ClipboardCheck, FileText, ScrollText, History, Building2 } from "lucide-react";
import { prisma } from "@/lib/db";
import { applicationScope } from "@/lib/scope";
import { licenceTypeLabel, regionLabel } from "@/lib/guyana";
import { getConfigNumber } from "@/lib/config";
import { StatusBadge } from "@/components/StatusBadge";
import { ProgressTrack } from "@/components/ProgressTrack";
import { Timeline } from "@/components/Timeline";
import { Badge } from "@/components/ui/badge";
import { LicenceBadge } from "@/components/staff/LicenceBadge";
import { fmtDate, fmtDateTime, fmtMoney } from "@/lib/format";
import { AGENCY_LABEL, outcomeLabel, OUTCOME_TONE, standardAreaLabel, findingLevelLabel, type AssessmentOutcome } from "@/lib/standards";
import { OPEN_RESTRICTING_ENFORCEMENT_WHERE, licenceState } from "@/lib/licence-status";
import { feePaidOn, feeState, issueBlockers, unacceptedRequiredDocs } from "@/lib/licensing";
import { CaseActions } from "./CaseActions";
import { DocumentReviewList } from "./DocumentReviewList";
import { ChangeCheckResult } from "./ChangeCheckResult";
import { dateKey, isRecorded } from "@/lib/external-checks";
import { areaSummary } from "@/lib/assessment-areas";

export const dynamic = "force-dynamic";

export default async function ApplicationCaseFile({ params }: { params: { id: string } }) {
  const session = await pageSession();
  const app = await prisma.application.findFirst({
    where: { id: params.id, ...applicationScope(session) },
    include: {
      applicant: { select: { name: true, email: true } },
      reviewer: { select: { name: true } },
      documents: { orderBy: { uploadedAt: "asc" } },
      externalChecks: { orderBy: { requestedAt: "asc" } },
      events: {
        orderBy: { createdAt: "desc" },
        take: 50,
        include: { actor: { select: { name: true } } },
      },
      inspections: {
        orderBy: { scheduledFor: "desc" },
        include: {
          inspector: { select: { name: true } },
          findings: { orderBy: { createdAt: "asc" } },
          areaMarks: { select: { areaCode: true, note: true } },
        },
      },
      license: true,
      facility: {
        select: {
          adverseActions: { where: OPEN_RESTRICTING_ENFORCEMENT_WHERE, select: { actionType: true, status: true, resolvedAt: true } },
        },
      },
    },
  });
  if (!app) notFound();
  const recorderIds = Array.from(
    new Set(
      [...app.inspections.map((i) => i.recordedById), ...app.externalChecks.map((c) => c.changedById)].filter((x): x is string => !!x)
    )
  );
  const recorderNames = new Map(
    (recorderIds.length ? await prisma.user.findMany({ where: { id: { in: recorderIds } }, select: { id: true, name: true } }) : []).map((u) => [u.id, u.name] as const)
  );

  const [inspectors, provisionalMonths, validityMonths] = await Promise.all([
    prisma.user.findMany({
      where: { role: "INSPECTOR", status: "ACTIVE", coverageRegions: { some: { id: app.regionId } } },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    getConfigNumber("LICENCE", "PROVISIONAL_MAX_MONTHS"),
    getConfigNumber("LICENCE", "VALIDITY_MONTHS"),
  ]);

  const open = app.inspections.find((i) => !i.completedAt) ?? null;
  const lic = app.license;
  const licState = lic ? licenceState(lic) : null;
  const canAct = session.role === "REGULATOR" || session.role === "ADMIN";
  // Documents can be reviewed until a licence decision, so a case sent on
  // with documents still open can be completed before issue.
  const canReviewDocs =
    canAct &&
    [
      "SUBMITTED",
      "UNDER_REVIEW",
      "DOCS_REQUESTED",
      "EXTERNAL_CHECKS",
      "REGISTERED",
      "ASSESSMENT_SCHEDULED",
      "ASSESSMENT_COMPLETE",
      "COMPLIANCE_NOTICE",
      "PROVISIONAL",
    ].includes(app.status);
  const latestOutcome = app.inspections.filter((i) => i.completedAt).sort((a, b) => +b.completedAt! - +a.completedAt!)[0]?.outcome ?? null;
  const fee = feeState({ ...app, latestOutcome });
  const paidOn = feePaidOn(app);
  const feeText =
    fee === "PAID" ? `Paid on ${fmtDate(paidOn)}` : fee === "DUE" ? "Due" : fee === "NOT_DUE" ? "Not due" : "Not yet due";
  const blockers = issueBlockers({ ...app, latestOutcome });
  const unaccepted = unacceptedRequiredDocs(app.licenseType, app.documents).length;

  return (
    <div className="space-y-6">
      <Link
        href="/regulator/applications"
        className="inline-flex min-h-[3rem] items-center gap-1 text-base font-medium text-brand-700 hover:underline"
      >
        <ChevronLeft className="h-5 w-5" aria-hidden="true" /> Applications
      </Link>

      {/* Header */}
      <header className="card">
        <div className="card-body space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold leading-tight sm:text-3xl">{app.centerName}</h1>
              {app.caseNumber && (
                <p className="mt-1 font-mono text-base text-muted" data-testid="case-number">
                  <span className="sr-only">Case number </span>
                  {app.caseNumber}
                </p>
              )}
              <p className="mt-1 text-base text-muted">
                {licenceTypeLabel(app.licenseType)} · {regionLabel(app.regionId)}
              </p>
            </div>
            <div className="shrink-0" data-testid="case-status">
              <StatusBadge status={app.status} />
            </div>
          </div>
          <ProgressTrack
            status={app.status}
            fromStatus={app.events.find((e) => e.toStatus === app.status)?.fromStatus}
          />
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {canAct && (
            <CaseActions
              applicationId={app.id}
              status={app.status}
              checks={app.externalChecks.map((c) => ({ agency: c.agency, status: c.status }))}
              openAssessment={
                open
                  ? {
                      id: open.id,
                      scheduledFor: open.scheduledFor.toISOString(),
                      inspectorName: open.inspector?.name ?? null,
                      areas: areaSummary(open.areaMarks, open.findings),
                    }
                  : null
              }
              licence={
                lic
                  ? { licenseNumber: lic.licenseNumber, provisional: lic.provisional, active: lic.status === "ACTIVE" }
                  : null
              }
              inspectors={inspectors}
              provisionalMonths={provisionalMonths}
              validityMonths={validityMonths}
              issueBlockers={blockers}
              unacceptedDocs={unaccepted}
              feeText={feeText}
            />
          )}

          {app.status === "DOCS_REQUESTED" && app.reviewerNotes && (
            <p className="rounded-lg border border-warning-200 bg-warning-50 px-4 py-3 text-base text-warning-700">
              {app.reviewerNotes}
            </p>
          )}

          {/* Centre facts */}
          <Section title="Centre" icon={<Building2 />}>
            <dl className="grid gap-x-6 gap-y-4 px-5 py-5 sm:grid-cols-2 sm:px-6">
              <Fact label="Region" value={regionLabel(app.regionId)} />
              <Fact label="Village or town" value={app.city} />
              <Fact label="Address" value={[app.addressLine1, app.addressLine2].filter(Boolean).join(", ")} />
              <Fact label="Licence type" value={licenceTypeLabel(app.licenseType)} />
              <Fact label="Places" value={String(app.proposedCapacity)} />
              <Fact label="Ages" value={app.proposedAges || "—"} />
              <Fact label="Days" value={app.daysOfOperation ?? "—"} />
              <Fact label="Hours" value={app.hoursOfOperation ?? "—"} />
              <Fact label="Provider" value={app.applicant.name} />
              <Fact label="Phone" value={app.contactPhone ?? "—"} />
              <Fact label="Email" value={app.contactEmail ?? app.applicant.email} />
              <Fact label="Submitted" value={fmtDate(app.submittedAt)} />
              <Fact label="Licensing officer" value={app.reviewer?.name ?? "—"} />
            </dl>
          </Section>

          {/* Documents */}
          <Section
            title="Documents"
            icon={<FileText />}
            aside={
              app.documents.length ? (
                <span className="text-sm text-muted">
                  {app.documents.filter((d) => d.status === "ACCEPTED").length} of {app.documents.length} accepted
                </span>
              ) : null
            }
          >
            <DocumentReviewList documents={app.documents} canReview={canReviewDocs} />
          </Section>

          {/* External checks */}
          <Section title="External checks" icon={<Flame />}>
            {app.externalChecks.length === 0 ? (
              <p className="px-5 py-5 text-base text-muted sm:px-6">Not sent yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {app.externalChecks.map((c) => (
                  <li key={c.id} className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-6">
                    <div className="min-w-0">
                      <p className="text-base font-semibold text-foreground">{AGENCY_LABEL[c.agency] ?? c.agency}</p>
                      <p className="text-sm text-muted">
                        {c.completedAt ? fmtDate(c.completedAt) : `Sent ${fmtDate(c.requestedAt)}`}
                        {c.reference ? ` · ${c.reference}` : ""}
                      </p>
                      {c.changedAt && (
                        <p className="text-sm text-muted">
                          Changed by {(c.changedById && recorderNames.get(c.changedById)) || "CPA officer"}, {fmtDate(c.changedAt)}
                        </p>
                      )}
                      {c.notes && <p className="mt-1 text-[0.9375rem] text-ink-700">{c.notes}</p>}
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      {canAct && app.status === "EXTERNAL_CHECKS" && isRecorded(c.status) && (
                        <ChangeCheckResult
                          applicationId={app.id}
                          agency={c.agency}
                          current={{ status: c.status, completedOn: dateKey(c.completedAt), reference: c.reference, notes: c.notes }}
                        />
                      )}
                      <CheckBadge status={c.status} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          {/* Assessments */}
          <Section title="Assessments" icon={<ClipboardCheck />}>
            {app.inspections.length === 0 ? (
              <p className="px-5 py-5 text-base text-muted sm:px-6">None yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {app.inspections.map((i) => (
                  <li key={i.id} className="px-5 py-4 sm:px-6">
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-base font-semibold text-foreground">{fmtDateTime(i.scheduledFor)}</p>
                        <p className="text-sm text-muted">{i.inspector?.name ?? "Unassigned"}</p>
                        {i.recordedById && i.recordedById !== i.inspectorId && recorderNames.get(i.recordedById) && (
                          <p className="text-sm text-muted">Recorded by {recorderNames.get(i.recordedById)}</p>
                        )}
                        {(!i.completedAt || i.areaMarks.length > 0) && (() => {
                          const a = areaSummary(i.areaMarks, i.findings);
                          return (
                            <p className="text-sm text-muted">
                              {a.satisfactory} of {a.total} areas satisfactory{a.withNotes ? `, ${a.withNotes} with notes` : ""}
                            </p>
                          );
                        })()}
                      </div>
                      {i.outcome ? (
                        <Badge tone={OUTCOME_TONE[i.outcome as AssessmentOutcome] ?? "neutral"} dot>
                          {outcomeLabel(i.outcome)}
                        </Badge>
                      ) : (
                        <Badge tone="info" dot>Scheduled</Badge>
                      )}
                    </div>
                    {i.findings.length > 0 && (
                      <ul className="mt-3 space-y-2">
                        {i.findings.map((f) => (
                          <li key={f.id} className="rounded-md border border-line bg-ink-50 px-3 py-2 text-[0.9375rem]">
                            <span className="font-medium text-foreground">{standardAreaLabel(f.indicatorCode)}</span>
                            <span className="text-muted"> · {findingLevelLabel(f.severity)}</span>
                            <p className="text-ink-700">{f.description}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                    {i.notes && <p className="mt-2 text-[0.9375rem] text-ink-700">{i.notes}</p>}
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>

        {/* Right rail */}
        <aside className="space-y-6">
          <Section title="Licence" icon={<ScrollText />}>
            {lic ? (
              <div className="space-y-4 px-5 py-5 sm:px-6">
                <div>
                  <p className="text-sm text-muted">CPA licence number</p>
                  <p className="tabular mt-0.5 text-xl font-semibold tracking-tight text-foreground" data-testid="licence-number">
                    {lic.licenseNumber}
                  </p>
                </div>
                <LicenceBadge licence={lic} enforcement={app.facility?.adverseActions ?? []} />
                <dl className="grid grid-cols-2 gap-4">
                  <Fact label="Type" value={lic.provisional ? "Provisional" : "Full"} />
                  <Fact label="Places" value={String(lic.capacity)} />
                  <Fact label="Issued" value={fmtDate(lic.issuedAt)} />
                  <Fact
                    label={licState === "EXPIRED" ? "Expired" : "Expires"}
                    value={licState === "REVOKED" ? "—" : fmtDate(lic.expiresAt)}
                  />
                  <Fact label="Licence fee" value={fmtMoney(lic.feeAmount)} />
                  <Fact label="Fee" value={feeText} />
                </dl>
              </div>
            ) : (
              <div className="space-y-4 px-5 py-5 sm:px-6">
                <p className="text-base text-muted">Not issued.</p>
                <dl className="grid grid-cols-2 gap-4">
                  <Fact label="Fee" value={feeText} />
                  {app.feeAmount != null && <Fact label="Licence fee" value={fmtMoney(app.feeAmount)} />}
                </dl>
              </div>
            )}
          </Section>

          <Section title="Activity" icon={<History />}>
            <div className="px-5 py-5 sm:px-6">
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
          </Section>
        </aside>
      </div>
    </div>
  );
}

function Section({
  title,
  icon,
  aside,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="card overflow-hidden" aria-label={title}>
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
          <span className="text-brand-700 [&>svg]:h-5 [&>svg]:w-5" aria-hidden="true">
            {icon}
          </span>
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-0.5 break-words text-base text-foreground">{value || "—"}</dd>
    </div>
  );
}

function CheckBadge({ status }: { status: string }) {
  if (status === "PASSED") return <Badge tone="success" dot>Passed</Badge>;
  if (status === "FAILED") return <Badge tone="danger" dot>Failed</Badge>;
  return <Badge tone="warn" dot>Waiting</Badge>;
}
