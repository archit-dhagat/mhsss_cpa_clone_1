import Link from "next/link";
import { ArrowRight, FileText } from "lucide-react";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/db";
import { canApply } from "@/lib/subsidy";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { CaseCard, CASE_CARD_INCLUDE, toCaseCard } from "@/components/subsidy/CaseCard";
import { getDraftSummary } from "@/lib/drafts-server";
import { DraftCard } from "@/components/drafts/DraftCard";

export default async function ParentSubsidyList() {
  const session = (await getSession())!;
  const cases = await prisma.capsApplication.findMany({
    where: { applicantId: session.userId },
    orderBy: [{ submittedAt: "desc" }, { createdAt: "desc" }],
    include: CASE_CARD_INCLUDE,
  });
  const mayApply = session.role === "PARENT" && canApply(cases);
  const draft = mayApply ? await getDraftSummary(session.userId, "SUBSIDY") : null;

  const applyButton = (
    <Button asChild size="lg" className="w-full sm:w-auto">
      <Link href="/parent/subsidy/apply">
        Apply for the childcare subsidy <ArrowRight aria-hidden="true" />
      </Link>
    </Button>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="text-display-sm">Childcare subsidy</h1>
        {mayApply && cases.length > 0 && !draft && applyButton}
      </div>

      {draft && <DraftCard draft={draft} />}

      {cases.length === 0 ? (
        !draft && <EmptyState icon={<FileText />} title="No applications yet" action={mayApply ? applyButton : undefined} />
      ) : (
        <ul className="space-y-4">
          {cases.map((c) => (
            <li key={c.id}>
              <CaseCard c={toCaseCard(c)} href={`/parent/subsidy/${c.id}`} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
