import { PROGRESS_STEPS, APP_STATUS_LABEL, progressIndex, type AppStatus } from "@/lib/statuses";
import { StageTracker } from "@/components/ui/stage-tracker";

const STAGES = PROGRESS_STEPS.map((step) => ({ id: step, label: APP_STATUS_LABEL[step] }));

// A provisional licence sits on the final step but is not the end of the
// process: the step is relabelled and shown in progress, not complete.
const PROVISIONAL_STAGES = STAGES.map((s) => (s.id === "LICENSED" ? { ...s, label: "Provisional licence" } : s));

/**
 * Licence application pipeline, drawn with the shared StageTracker.
 * For a refused, revoked or withdrawn case, pass `fromStatus` (the status it
 * left, from its history) so the steps it reached show as done.
 */
export function ProgressTrack({ status, fromStatus }: { status: AppStatus | string; fromStatus?: string | null }) {
  const isFailed = status === "REFUSED" || status === "REVOKED" || status === "WITHDRAWN";
  const isProvisional = status === "PROVISIONAL";
  const idx = progressIndex(status as AppStatus);
  const stoppedAt = isFailed && fromStatus ? progressIndex(fromStatus as AppStatus) : -1;
  const failedLabel =
    status === "REFUSED" ? "Application refused" : status === "REVOKED" ? "Licence revoked" : "Application withdrawn";

  return (
    <StageTracker
      stages={isProvisional ? PROVISIONAL_STAGES : STAGES}
      currentIndex={idx}
      failed={isFailed}
      failedLabel={failedLabel}
      failedAt={stoppedAt >= 0 ? stoppedAt : undefined}
      holdLast={isProvisional}
    />
  );
}
