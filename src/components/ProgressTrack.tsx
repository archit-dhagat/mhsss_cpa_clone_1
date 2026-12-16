import { PROGRESS_STEPS, APP_STATUS_LABEL, progressIndex, type AppStatus } from "@/lib/statuses";
import { Check } from "lucide-react";

export function ProgressTrack({ status }: { status: AppStatus | string }) {
  const idx = progressIndex(status as AppStatus);
  const isFailed = status === "REFUSED" || status === "REVOKED" || status === "WITHDRAWN";

  return (
    <div className="w-full">
      <div className="flex items-center">
        {PROGRESS_STEPS.map((step, i) => {
          const done = !isFailed && idx >= i;
          const current = !isFailed && idx === i;
          return (
            <div key={step} className="flex-1 flex items-center">
              <div className="flex flex-col items-center flex-1">
                <div
                  className={[
                    "h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold",
                    done && !current ? "bg-emerald-600 text-white" : "",
                    current ? "bg-navy-900 text-white ring-4 ring-navy-100" : "",
                    !done && !current ? "bg-slate-200 text-slate-500" : "",
                  ].join(" ")}
                >
                  {done && !current ? <Check className="h-4 w-4" /> : i + 1}
                </div>
                <div
                  className={[
                    "mt-2 text-[10px] font-medium text-center w-20",
                    current ? "text-navy-900" : done ? "text-emerald-700" : "text-slate-500",
                  ].join(" ")}
                >
                  {APP_STATUS_LABEL[step]}
                </div>
              </div>
              {i < PROGRESS_STEPS.length - 1 && (
                <div
                  className={[
                    "h-0.5 flex-1 mb-7 -mx-1",
                    done ? "bg-emerald-600" : "bg-slate-200",
                  ].join(" ")}
                />
              )}
            </div>
          );
        })}
      </div>
      {isFailed && (
        <div className="mt-3 text-center text-sm font-semibold text-red-700">
          Application {status === "REFUSED" || status === "REVOKED" ? "denied" : "withdrawn"}.
        </div>
      )}
    </div>
  );
}
