import * as React from "react";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/cn";

export interface Stage {
  id: string;
  label: string;
  /** Optional short line under the label, e.g. a date. */
  meta?: string;
}

type StageState = "done" | "current" | "upcoming" | "stopped";

/**
 * Horizontal application-status steps: done / current / upcoming.
 * On narrow screens it collapses to a segmented bar with "Step n of m", so a
 * seven-step licence pipeline never forces sideways scrolling.
 */
export function StageTracker({
  stages,
  currentIndex,
  failed,
  failedLabel,
  failedAt,
  holdLast,
  className,
}: {
  stages: Stage[];
  /** Index of the stage in progress. Reaching the last stage marks everything complete. */
  currentIndex: number;
  /** Terminal failure (refused / revoked / withdrawn): no stage is highlighted. */
  failed?: boolean;
  failedLabel?: string;
  /** With `failed`: index of the stage the case stopped at. Earlier stages show as done. */
  failedAt?: number;
  /** Show the last stage as in progress rather than complete (e.g. a provisional licence). */
  holdLast?: boolean;
  className?: string;
}) {
  const total = stages.length;
  const index = Math.min(Math.max(currentIndex, 0), total - 1);
  const complete = !failed && !holdLast && index === total - 1;

  const stateOf = (i: number): StageState => {
    if (failed) {
      if (failedAt === undefined || failedAt < 0) return "upcoming";
      return i < failedAt ? "done" : i === failedAt ? "stopped" : "upcoming";
    }
    if (i < index || complete) return "done";
    return i === index ? "current" : "upcoming";
  };

  return (
    <div className={cn("w-full", className)}>
      {/* Compact: phones */}
      <div className="md:hidden">
        <div className="flex items-baseline justify-between gap-3">
          <p className={cn("text-base font-semibold", failed ? "text-danger-700" : "text-foreground")}>
            {failed ? failedLabel ?? "Closed" : stages[index]?.label}
          </p>
          {!failed && (
            <p className="tabular shrink-0 text-sm text-muted">
              Step {index + 1} of {total}
            </p>
          )}
        </div>
        <div className="mt-2.5 flex gap-1" aria-hidden="true">
          {stages.map((s, i) => {
            const st = stateOf(i);
            return (
              <span
                key={s.id}
                className={cn(
                  "h-1.5 flex-1 rounded-full",
                  st === "done" ? "bg-primary" : st === "current" ? "bg-gold-400" : st === "stopped" ? "bg-danger-600" : "bg-ink-200"
                )}
              />
            );
          })}
        </div>
        {!failed && !complete && index < total - 1 && <p className="mt-2 text-sm text-muted">Next: {stages[index + 1].label}</p>}
      </div>

      {/* Full: tablets and up */}
      <ol className="hidden md:flex" aria-label="Progress">
        {stages.map((s, i) => {
          const st = stateOf(i);
          const last = i === total - 1;
          return (
            <li
              key={s.id}
              aria-current={st === "current" ? "step" : undefined}
              className="relative flex min-w-0 flex-1 flex-col items-center px-1 text-center"
            >
              {!last && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute left-[calc(50%+1.25rem)] right-[calc(-50%+1.25rem)] top-[0.9375rem] h-0.5 rounded-full",
                    st === "done" ? "bg-primary" : "bg-ink-200"
                  )}
                />
              )}
              <span
                className={cn(
                  "tabular relative z-10 flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold transition-colors",
                  st === "done" && "bg-primary text-primary-fg",
                  st === "current" &&
                    "bg-surface text-brand-800 shadow-[0_0_0_2px_rgb(var(--primary)),0_0_0_6px_rgb(var(--brand-100))]",
                  st === "upcoming" && "bg-ink-100 text-muted ring-1 ring-inset ring-ink-200",
                  st === "stopped" && "bg-danger-600 text-paper"
                )}
              >
                {st === "done" ? (
                  <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                ) : st === "stopped" ? (
                  <X className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                ) : (
                  i + 1
                )}
              </span>
              <span
                className={cn(
                  "mt-2.5 text-sm leading-tight",
                  st === "current"
                    ? "font-semibold text-foreground"
                    : st === "stopped"
                    ? "font-semibold text-danger-700"
                    : st === "done"
                    ? "font-medium text-ink-700"
                    : "text-muted"
                )}
              >
                {/* The stage a case stopped at reads as the outcome ("Declined"), not "Under review (Declined)". */}
                {st === "stopped" ? failedLabel ?? s.label : s.label}
                {st !== "stopped" && (
                  <span className="sr-only">
                    {st === "done" ? " (complete)" : st === "current" ? " (in progress)" : " (not started)"}
                  </span>
                )}
              </span>
              {s.meta && <span className="mt-0.5 text-2xs text-muted">{s.meta}</span>}
            </li>
          );
        })}
      </ol>

      {failed && (
        <p className="mt-4 hidden items-center justify-center gap-2 text-sm font-medium text-danger-700 md:flex">
          <X className="h-4 w-4" aria-hidden="true" />
          {failedLabel ?? "Closed"}
        </p>
      )}
    </div>
  );
}
