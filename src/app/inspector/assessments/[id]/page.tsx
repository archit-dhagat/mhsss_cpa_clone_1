import { pageSession } from "@/app/regulator/_lib/session";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { prisma } from "@/lib/db";
import { canActOnInspection } from "@/lib/scope";
import { licenceTypeLabel, regionLabel } from "@/lib/guyana";
import { fmtDateTime } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { outcomeLabel, OUTCOME_TONE, type AssessmentOutcome } from "@/lib/standards";
import { AssessmentForm } from "./AssessmentForm";
import { StaffTrainingCard } from "./StaffTrainingCard";

export const dynamic = "force-dynamic";

export default async function AssessmentPage({ params }: { params: { id: string } }) {
  const session = await pageSession();
  const insp = await prisma.inspection.findUnique({
    where: { id: params.id },
    include: {
      inspector: { select: { name: true } },
      application: { include: { applicant: { select: { name: true } } } },
      findings: { orderBy: { createdAt: "asc" } },
      areaMarks: { select: { areaCode: true, note: true } },
    },
  });
  // Assigned inspector (in region) or admin only.
  if (!insp || !canActOnInspection(session, insp)) notFound();

  const app = insp.application;
  const done = !!insp.completedAt;
  // The outcome can only be recorded while the application awaits it.
  const readOnly = done || app.status !== "ASSESSMENT_SCHEDULED";

  return (
    <div className="space-y-6">
      <Link href="/inspector" className="inline-flex min-h-[3rem] items-center gap-1 text-base font-medium text-brand-700 hover:underline">
        <ChevronLeft className="h-5 w-5" aria-hidden="true" /> My assessments
      </Link>

      <header className="card">
        <div className="card-body space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold leading-tight sm:text-3xl">{app.centerName}</h1>
              {app.caseNumber && (
                <p className="mt-1 font-mono text-base text-muted">
                  <span className="sr-only">Case number </span>
                  {app.caseNumber}
                </p>
              )}
              <p className="mt-1 text-base text-muted">
                {licenceTypeLabel(app.licenseType)} · {regionLabel(app.regionId)}
              </p>
            </div>
            {done ? (
              <Badge tone={OUTCOME_TONE[insp.outcome as AssessmentOutcome] ?? "neutral"} dot>
                {outcomeLabel(insp.outcome)}
              </Badge>
            ) : (
              <Badge tone="info" dot>Scheduled</Badge>
            )}
          </div>
          <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
            <Fact label={done ? "Assessed" : "Date and time"} value={fmtDateTime(done ? insp.completedAt : insp.scheduledFor)} />
            <Fact label="Address" value={`${app.addressLine1}, ${app.city}`} />
            <Fact label="Places" value={String(app.proposedCapacity)} />
            <Fact label="Provider" value={`${app.applicant.name}${app.contactPhone ? ` · ${app.contactPhone}` : ""}`} />
          </dl>
          {insp.notes && <p className="rounded-md border border-line bg-ink-50 px-3 py-2.5 text-base text-ink-700">{insp.notes}</p>}
        </div>
      </header>

      <StaffTrainingCard facilityId={app.facilityId} session={session} />

      <AssessmentForm
        inspectionId={insp.id}
        readOnly={readOnly}
        marks={insp.areaMarks}
        findings={insp.findings.map((f) => ({
          id: f.id,
          indicatorCode: f.indicatorCode,
          description: f.description,
          severity: f.severity,
        }))}
      />
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-0.5 break-words text-base text-foreground">{value}</dd>
    </div>
  );
}
