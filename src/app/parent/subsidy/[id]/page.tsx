import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, CircleCheck } from "lucide-react";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/db";
import { canApply, effectiveStatus, isRenewalDue, stageIndex, SUBSIDY_STAGES } from "@/lib/subsidy";
import { getSubsidyTerms, loadScopedCase } from "@/lib/subsidy-server";
import { Button } from "@/components/ui/button";
import { StageTracker } from "@/components/ui/stage-tracker";
import { SubsidyStatusBadge } from "@/components/subsidy/SubsidyStatusBadge";
import { AwardPanel } from "@/components/subsidy/AwardPanel";
import { ChildrenSection, CentreSection, DocumentsSection } from "@/components/subsidy/CaseSections";

export default async function ParentCasePage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { submitted?: string };
}) {
  const session = (await getSession())!;
  const c = await loadScopedCase(session, params.id);
  if (!c) notFound();

  const status = effectiveStatus(c);
  const renewal = isRenewalDue(c);
  const terms = await getSubsidyTerms();
  const mayRenew =
    renewal &&
    session.role === "PARENT" &&
    canApply(await prisma.capsApplication.findMany({ where: { applicantId: c.applicantId }, select: { status: true, periodEnd: true } }));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {searchParams.submitted === "1" && (
        <div role="status" className="flex items-center gap-3 rounded-lg border border-success-200 bg-success-50 p-4 text-success-700">
          <CircleCheck className="h-6 w-6 shrink-0" aria-hidden="true" />
          <p className="text-lg font-medium">Application submitted</p>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="tabular text-[0.9375rem] text-muted">{c.caseNumber}</p>
          <h1 className="text-display-sm">Childcare subsidy</h1>
        </div>
        <SubsidyStatusBadge status={status} renewalDue={renewal} />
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

      <AwardPanel c={c} status={status} letterHref={`/parent/subsidy/${c.id}/letter`} perChildIfApproved={terms.perChild} />

      {mayRenew && (
        <Button asChild size="lg" className="w-full sm:w-auto">
          <Link href="/parent/subsidy/apply">
            Apply again <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <CentreSection c={c} />
        <ChildrenSection c={c} />
        <div className="lg:col-span-2">
          <DocumentsSection c={c} />
        </div>
      </div>
    </div>
  );
}
