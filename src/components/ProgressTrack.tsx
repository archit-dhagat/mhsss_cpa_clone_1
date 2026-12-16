import { PROGRESS_STEPS, APP_STATUS_LABEL, progressIndex, type AppStatus } from "@/lib/statuses";
import { StageTracker } from "@/components/ui/stage-tracker";

const STAGES = PROGRESS_STEPS.map((step) => ({ id: step, label: APP_STATUS_LABEL[step] }));

/** Licence application pipeline, drawn with the shared StageTracker. */
export function ProgressTrack({ status }: { status: AppStatus | string }) {
  const isFailed = status === "REFUSED" || status === "REVOKED" || status === "WITHDRAWN";
  const idx = progressIndex(status as AppStatus);
  const failedLabel =
    status === "REFUSED" ? "Application refused" : status === "REVOKED" ? "Licence revoked" : "Application withdrawn";

  return <StageTracker stages={STAGES} currentIndex={idx} failed={isFailed} failedLabel={failedLabel} />;
}
