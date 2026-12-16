import Link from "next/link";
import { Building2, CalendarDays, ChevronRight, Wallet } from "lucide-react";
import { fmtDate, fmtMoney } from "@/lib/format";
import { effectiveStatus, isRenewalDue } from "@/lib/subsidy";
import { SubsidyStatusBadge } from "./SubsidyStatusBadge";
import { Fact } from "./Fact";

export interface CaseCardData {
  id: string;
  caseNumber: string;
  status: string;
  submittedAt: Date | null;
  awardTotalGyd: number | null;
  periodStart: Date | null;
  periodEnd: Date | null;
  childCount: number;
  centreName: string | null;
}

/** One subsidy case as a tappable card (parent side). */
export function CaseCard({ c, href }: { c: CaseCardData; href: string }) {
  const status = effectiveStatus(c);
  const hasAward = c.awardTotalGyd != null && (status === "APPROVED" || status === "ENDED");
  return (
    <Link
      href={href}
      className="card group block p-5 transition-[border-color,box-shadow] duration-200 hover:border-line-strong hover:shadow-md sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="tabular text-[0.9375rem] text-muted">{c.caseNumber}</p>
          <div className="mt-1.5">
            <SubsidyStatusBadge status={status} renewalDue={isRenewalDue(c)} />
          </div>
        </div>
        <span className="inline-flex min-h-[3rem] items-center gap-1 font-medium text-brand-700 group-hover:underline">
          View <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>
      <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {hasAward ? (
          <Fact label="Award" icon={<Wallet aria-hidden="true" />}>
            <span className="tabular">{fmtMoney(c.awardTotalGyd)}</span>
          </Fact>
        ) : (
          <Fact label="Submitted" icon={<CalendarDays aria-hidden="true" />}>
            {fmtDate(c.submittedAt)}
          </Fact>
        )}
        {hasAward ? (
          <Fact label="Period" icon={<CalendarDays aria-hidden="true" />}>
            {fmtDate(c.periodStart)} – {fmtDate(c.periodEnd)}
          </Fact>
        ) : (
          <Fact label="Children">{c.childCount}</Fact>
        )}
        <Fact label="Centre" icon={<Building2 aria-hidden="true" />}>
          {c.centreName ?? "—"}
        </Fact>
      </dl>
    </Link>
  );
}

export const CASE_CARD_INCLUDE = {
  chosenFacility: { select: { name: true } },
  _count: { select: { children: true } },
} as const;

export function toCaseCard(c: {
  id: string;
  caseNumber: string;
  status: string;
  submittedAt: Date | null;
  awardTotalGyd: number | null;
  periodStart: Date | null;
  periodEnd: Date | null;
  chosenFacility: { name: string } | null;
  _count: { children: number };
}): CaseCardData {
  return {
    id: c.id,
    caseNumber: c.caseNumber,
    status: c.status,
    submittedAt: c.submittedAt,
    awardTotalGyd: c.awardTotalGyd,
    periodStart: c.periodStart,
    periodEnd: c.periodEnd,
    childCount: c._count.children,
    centreName: c.chosenFacility?.name ?? null,
  };
}
