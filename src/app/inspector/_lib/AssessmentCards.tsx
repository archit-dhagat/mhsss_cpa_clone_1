import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { findRegion, licenceTypeLabel } from "@/lib/guyana";
import { fmtDateTime } from "@/lib/format";
import { outcomeLabel, OUTCOME_TONE, type AssessmentOutcome } from "@/lib/standards";

export interface AssessmentItem {
  id: string;
  scheduledFor: Date;
  completedAt: Date | null;
  outcome: string | null;
  findingsCount?: number;
  application: { caseNumber?: string | null; centerName: string; licenseType: string; city: string; regionId: string };
}

/** Assessment list as cards: one tap target per assessment, readable on phones. */
export function AssessmentCards({ items, empty }: { items: AssessmentItem[]; empty: string }) {
  if (items.length === 0) return <EmptyState title={empty} />;
  const now = Date.now();
  return (
    <ul className="space-y-3">
      {items.map((i) => {
        const overdue = !i.completedAt && i.scheduledFor.getTime() < now;
        return (
          <li key={i.id}>
            <Link
              href={`/inspector/assessments/${i.id}`}
              className="card flex items-center gap-4 px-4 py-4 transition-colors hover:border-line-strong sm:px-5"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-base font-semibold text-foreground">{i.application.centerName}</p>
                {i.application.caseNumber && (
                  <p className="font-mono text-sm text-muted">
                    <span className="sr-only">Case number </span>
                    {i.application.caseNumber}
                  </p>
                )}
                <p className="text-sm text-muted">
                  {i.application.city} · Region {findRegion(i.application.regionId)?.number ?? "—"} ·{" "}
                  {licenceTypeLabel(i.application.licenseType)}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <span className="tabular text-[0.9375rem] font-medium text-foreground">
                    {fmtDateTime(i.completedAt ?? i.scheduledFor)}
                  </span>
                  {i.completedAt ? (
                    <Badge tone={OUTCOME_TONE[i.outcome as AssessmentOutcome] ?? "neutral"} dot>
                      {outcomeLabel(i.outcome)}
                    </Badge>
                  ) : overdue ? (
                    <Badge tone="danger" dot>Overdue</Badge>
                  ) : (
                    <Badge tone="info" dot>Scheduled</Badge>
                  )}
                </div>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 text-ink-400" aria-hidden="true" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
