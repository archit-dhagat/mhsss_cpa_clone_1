import Link from "next/link";
import { ArrowRight, FilePlus, HandCoins, HeartHandshake, ListChecks, Search } from "lucide-react";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/db";
import { fmtMoney } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { InfoTip } from "@/components/ui/InfoTip";
import { Photo } from "@/components/ui/photo";
import { PHOTOS } from "@/components/landing/photos";
import { CaseCard, CASE_CARD_INCLUDE, toCaseCard } from "@/components/subsidy/CaseCard";
import {
  canApply,
  effectiveStatus,
  isOpen,
  isRenewalDue,
  SUBSIDY_RULES,
} from "@/lib/subsidy";
import { getSubsidyTerms } from "@/lib/subsidy-server";
import { getDraftSummary } from "@/lib/drafts-server";
import { DraftCard } from "@/components/drafts/DraftCard";

export default async function ParentHome() {
  const session = (await getSession())!;

  const cases = await prisma.capsApplication.findMany({
    where: { applicantId: session.userId },
    orderBy: [{ submittedAt: "desc" }, { createdAt: "desc" }],
    include: CASE_CARD_INCLUDE,
  });

  const terms = await getSubsidyTerms();
  const now = new Date();
  const mayApply = session.role === "PARENT" && canApply(cases, now);
  // The case that matters now: waiting for a decision, else the running award, else the latest.
  const current =
    cases.find((c) => isOpen(effectiveStatus(c, now))) ??
    cases.find((c) => effectiveStatus(c, now) === "APPROVED") ??
    cases[0];
  const renewal = current ? isRenewalDue(current, now) : false;
  const adoptionCount =
    session.role === "PARENT"
      ? await prisma.adoptionApplication.count({ where: { applicantUserId: session.userId } })
      : 0;
  // Unsent forms saved by this parent. The subsidy draft is offered only while a new application is allowed.
  const [subsidyDraft, adoptionDraft] = await Promise.all([
    mayApply ? getDraftSummary(session.userId, "SUBSIDY") : null,
    session.role === "PARENT" ? getDraftSummary(session.userId, "ADOPTION") : null,
  ]);

  return (
    <div className="space-y-8">
      <h1 className="text-display-sm">Welcome, {session.name.split(" ")[0]}</h1>

      {(subsidyDraft || adoptionDraft) && (
        <div className="space-y-3">
          {subsidyDraft && <DraftCard draft={subsidyDraft} />}
          {adoptionDraft && <DraftCard draft={adoptionDraft} />}
        </div>
      )}

      {mayApply && (
        <section aria-labelledby="apply-heading" className="card overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <div className="flex flex-col justify-center gap-5 p-6 sm:p-8">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gold-50 text-gold-700"
                >
                  <HandCoins className="h-6 w-6" />
                </span>
                <h2 id="apply-heading" className="flex items-center gap-1 text-2xl font-semibold">
                  {renewal ? "Renew your subsidy" : "Childcare subsidy"}
                  <InfoTip label="About the childcare subsidy">
                    For working parents. Paid to the licensed centre you choose. Up to{" "}
                    {SUBSIDY_RULES.MAX_CHILDREN} children on one application.
                  </InfoTip>
                </h2>
              </div>
              <p className="tabular text-xl font-semibold text-foreground">
                {fmtMoney(terms.perChild)} per child · {terms.months} months
              </p>
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <Button asChild size="lg" className="w-full sm:w-auto">
                  <Link href="/parent/subsidy/apply">
                    Apply for the childcare subsidy <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="secondary" size="lg" className="w-full sm:w-auto">
                  <Link href="/services/childcare-subsidy#eligibility">
                    <ListChecks aria-hidden="true" />
                    Eligibility criteria
                  </Link>
                </Button>
              </div>
            </div>
            <Photo
              photo={PHOTOS.reading}
              sizes="(min-width: 768px) 40vw, 100vw"
              className="hidden h-full min-h-[16rem] w-full rounded-none md:block"
            />
          </div>
        </section>
      )}

      {current && (
        <section aria-labelledby="current-heading" className="space-y-3">
          <h2 id="current-heading" className="text-xl font-semibold">
            Your subsidy
          </h2>
          <CaseCard c={toCaseCard(current)} href={`/parent/subsidy/${current.id}`} />
          {cases.length > 1 && (
            <Link
              href="/parent/subsidy"
              className="inline-flex min-h-[3rem] items-center gap-1 font-medium text-brand-700 hover:underline"
            >
              All applications ({cases.length}) <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </section>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <section aria-labelledby="adoption-heading" className="card card-body flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700"
            >
              <HeartHandshake className="h-6 w-6" />
            </span>
            <h2 id="adoption-heading" className="text-xl font-semibold">
              Adoption and foster care
            </h2>
          </div>
          <p className="text-base text-muted">
            {adoptionCount > 0
              ? `${adoptionCount} application${adoptionCount === 1 ? "" : "s"} with the CPA.`
              : "Adopt a child or become a foster parent."}
          </p>
          <Button asChild variant="secondary" size="lg" className="mt-auto w-full sm:w-auto sm:self-start">
            {adoptionCount > 0 ? (
              <Link href="/adoption/track">
                <ListChecks aria-hidden="true" /> My applications
              </Link>
            ) : (
              <Link href="/adoption/apply">
                <FilePlus aria-hidden="true" /> Apply to adopt or foster
              </Link>
            )}
          </Button>
        </section>

        <section aria-labelledby="find-heading" className="card card-body flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700"
            >
              <Search className="h-6 w-6" />
            </span>
            <h2 id="find-heading" className="text-xl font-semibold">
              Find a licensed centre
            </h2>
          </div>
          <p className="text-base text-muted">Search by name, town or region.</p>
          <Button asChild variant="secondary" size="lg" className="mt-auto w-full sm:w-auto sm:self-start">
            <Link href="/search">
              <Search aria-hidden="true" /> Search centres
            </Link>
          </Button>
        </section>
      </div>
    </div>
  );
}
