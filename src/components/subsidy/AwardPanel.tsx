import Link from "next/link";
import { Building2, CalendarDays, FileDown, Wallet } from "lucide-react";
import { fmtDate, fmtMoney } from "@/lib/format";
import { SUBSIDY_AMOUNT_PER_CHILD_GYD, type SubsidyStatus } from "@/lib/subsidy";
import type { ScopedCase } from "@/lib/subsidy-server";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Fact } from "./Fact";

/** The headline of a case: the award when there is one, the decline reason, or the amount if approved. */
export function AwardPanel({
  c,
  status,
  letterHref,
  perChildIfApproved = SUBSIDY_AMOUNT_PER_CHILD_GYD,
}: {
  c: ScopedCase;
  status: SubsidyStatus;
  letterHref: string;
  perChildIfApproved?: number;
}) {
  const n = c.children.length;
  const hasAward = c.awardTotalGyd != null && (status === "APPROVED" || status === "ENDED");

  if (status === "DECLINED") {
    return (
      <Card className="border-danger-200">
        <CardContent className="space-y-1">
          <h2 className="text-lg font-semibold text-danger-700">Declined</h2>
          <p className="break-words text-base text-ink-700">{c.declineReason ?? c.reviewerNotes ?? "—"}</p>
          <p className="text-[0.9375rem] text-muted">{fmtDate(c.decidedAt)}</p>
        </CardContent>
      </Card>
    );
  }

  if (!hasAward) {
    const total = perChildIfApproved * n;
    return (
      <Card>
        <CardContent>
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Fact label="If approved" icon={<Wallet aria-hidden="true" />}>
              <span className="tabular">{fmtMoney(total)}</span>
            </Fact>
            <Fact label="Per child">
              <span className="tabular">
                {fmtMoney(perChildIfApproved)} × {n}
              </span>
            </Fact>
            <Fact label="Centre" icon={<Building2 aria-hidden="true" />}>
              {c.chosenFacility?.name ?? "—"}
            </Fact>
          </dl>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-brand-200">
      <CardContent className="space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[0.9375rem] font-medium text-brand-800">Award</p>
            <p className="tabular text-[2rem] font-semibold leading-tight text-foreground">{fmtMoney(c.awardTotalGyd)}</p>
            <p className="tabular text-base text-ink-700">
              {fmtMoney(c.awardPerChildGyd)} × {n} {n === 1 ? "child" : "children"}
            </p>
          </div>
          <Button asChild variant="secondary" className="w-full sm:w-auto">
            <Link href={letterHref}>
              <FileDown aria-hidden="true" /> Award letter
            </Link>
          </Button>
        </div>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Fact label="Period" icon={<CalendarDays aria-hidden="true" />}>
            {fmtDate(c.periodStart)} – {fmtDate(c.periodEnd)}
          </Fact>
          <Fact label="Centre" icon={<Building2 aria-hidden="true" />}>
            {c.chosenFacility?.name ?? "—"}
          </Fact>
        </dl>
      </CardContent>
    </Card>
  );
}
