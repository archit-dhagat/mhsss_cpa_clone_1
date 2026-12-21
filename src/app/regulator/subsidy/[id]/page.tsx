import { notFound } from "next/navigation";
import { CircleCheck, CircleX, ListChecks } from "lucide-react";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/db";
import { cn } from "@/lib/cn";
import { fmtDate, fmtMoney } from "@/lib/format";
import { effectiveStatus, eligibilityChecklist, isRenewalDue, stageIndex, SUBSIDY_RULES, SUBSIDY_STAGES } from "@/lib/subsidy";
import { canDecideCase, getSubsidyTerms, loadScopedCase } from "@/lib/subsidy-server";
import { Card, CardContent } from "@/components/ui/card";
import { InfoTip } from "@/components/ui/InfoTip";
import { StageTracker } from "@/components/ui/stage-tracker";
import { SubsidyStatusBadge } from "@/components/subsidy/SubsidyStatusBadge";
import { AwardPanel } from "@/components/subsidy/AwardPanel";
import { ChildrenSection, CentreSection, DocumentsSection, ParentSection } from "@/components/subsidy/CaseSections";
import { DecisionPanel } from "./DecisionPanel";

export default async function OfficerCasePage({ params }: { params: { id: string } }) {
  const session = (await getSession())!;
  const c = await loadScopedCase(session, params.id);
  if (!c) notFound();

  const now = new Date();
  const status = effectiveStatus(c, now);
  const terms = await getSubsidyTerms();

  const others = await prisma.capsApplication.findMany({
    where: { applicantId: c.applicantId, status: "APPROVED", id: { not: c.id } },
    select: { status: true, periodEnd: true },
  });
  const checklist = eligibilityChecklist({
    employerName: c.employerName,
    jobTitle: c.jobTitle,
    submittedAt: c.submittedAt,
    children: c.children,
    documents: c.documents,
    centreLicensed: !!c.chosenFacility && c.chosenFacility.status === "ACTIVE" && c.chosenFacility.licenses.length > 0,
    // An award inside its renewal window doesn't block: the renewal starts when it ends.
    otherActiveAward:
      status !== "APPROVED" && others.some((o) => effectiveStatus(o, now) === "APPROVED" && !isRenewalDue(o, now)),
  });
  const renewing = others.find((o) => effectiveStatus(o, now) === "APPROVED" && isRenewalDue(o, now));
  const renewingEnd = renewing?.periodEnd ?? null;
  const passed = checklist.filter((i) => i.ok).length;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="tabular text-[0.9375rem] text-muted">{c.caseNumber}</p>
          <h1 className="text-display-sm">{c.applicant.name}</h1>
        </div>
        <SubsidyStatusBadge status={status} />
      </div>

      <div className="card p-5 sm:p-6">
        <StageTracker
          stages={SUBSIDY_STAGES}
          currentIndex={stageIndex(status)}
          failed={status === "DECLINED"}
          failedLabel="Declined"
          failedAt={stageIndex(status)}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="space-y-4">
          <AwardPanel c={c} status={status} letterHref={`/regulator/subsidy/${c.id}/letter`} perChildIfApproved={terms.perChild} />
          <ParentSection c={c} showEmail />
          <ChildrenSection c={c} />
          <CentreSection c={c} />
          <DocumentsSection c={c} />
        </div>

        <div className="space-y-4 xl:sticky xl:top-4 xl:self-start">
          <Card>
            <CardContent className="space-y-3">
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                <ListChecks className="h-5 w-5 text-brand-700" aria-hidden="true" />
                Eligibility
                <span className="tabular text-base font-medium text-muted">
                  {passed}/{checklist.length}
                </span>
                <InfoTip label="About the eligibility checks">
                  Illustrative checks. The published rule is {fmtMoney(terms.perChild)} per child for{" "}
                  {terms.months} months for working parents at a licensed centre. Age limit (under{" "}
                  {SUBSIDY_RULES.CHILD_AGE_LIMIT_YEARS}), {SUBSIDY_RULES.MAX_CHILDREN}-child limit and proof list are placeholders. No income test is applied.
                </InfoTip>
              </h2>
              <ul className="space-y-2">
                {checklist.map((i) => (
                  <li key={i.id} className="flex items-start gap-2.5 text-base">
                    {i.ok ? (
                      <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-success-600" aria-hidden="true" />
                    ) : (
                      <CircleX className="mt-0.5 h-5 w-5 shrink-0 text-danger-600" aria-hidden="true" />
                    )}
                    <span className={cn(i.ok ? "text-foreground" : "font-medium text-danger-700")}>
                      {i.label}
                      <span className="sr-only">{i.ok ? ": met" : ": not met"}</span>
                    </span>
                    {i.id === "overlap" && (
                      <InfoTip label="About the running award check">
                        An award in its renewal window does not count; the renewal starts when it ends.
                        {renewingEnd && <> The current award ends {fmtDate(renewingEnd)}.</>}
                      </InfoTip>
                    )}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {canDecideCase(session, c.chosenFacility?.regionId) && (
            <DecisionPanel
              caseId={c.id}
              status={status}
              rawStatus={c.status}
              childCount={c.children.length}
              perChild={terms.perChild}
              months={terms.months}
              allChecksPass={passed === checklist.length}
            />
          )}
        </div>
      </div>
    </div>
  );
}
