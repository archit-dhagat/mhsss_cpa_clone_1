import { Badge } from "@/components/ui/badge";
import { SUBSIDY_STATUS_LABEL, SUBSIDY_STATUS_TONE, type SubsidyStatus } from "@/lib/subsidy";

/** Subsidy case status pill. The label carries the meaning. */
export function SubsidyStatusBadge({ status, renewalDue }: { status: SubsidyStatus; renewalDue?: boolean }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <Badge tone={SUBSIDY_STATUS_TONE[status]} dot>
        {SUBSIDY_STATUS_LABEL[status]}
      </Badge>
      {renewalDue && <Badge tone="gold">Renewal due</Badge>}
    </span>
  );
}
