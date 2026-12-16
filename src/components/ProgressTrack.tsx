import { PROGRESS_STEPS, APP_STATUS_LABEL, progressIndex, type AppStatus } from "@/lib/statuses";
import { StageTracker } from "@/components/ui/stage-tracker";

const STAGES = PROGRESS_STEPS.map((step) => ({ id: step, label: APP_STATUS_LABEL[step] }));

// A provisional licence sits on the final step but is not the end of the
// process: the step is relabelled and shown in progress, not complete.
const PROVISIONAL_STAGES = STAGES.map((s) => (s.id === "LICENSED" ? { ...s, label: "Provisional licence" } : s));

/** Licence application pipeline, drawn with the shared StageTracker. */
export function ProgressTrack({ status }: { status: AppStatus | string }) {
  const isFailed = status === "REFUSED" || status === "REVOKED" || status === "WITHDRAWN";
  const isProvisional = status === "PROVISIONAL";
  const idx = progressIndex(status as AppStatus);
  const failedLabel =
    status === "REFUSED" ? "Application refused" : status === "REVOKED" ? "Licence revoked" : "Application withdrawn";

  return (
    <StageTracker
      stages={isProvisional ? PROVISIONAL_STAGES : STAGES}
      currentIndex={idx}
      failed={isFailed}
      failedLabel={failedLabel}
      holdLast={isProvisional}
    />
  );
}
