import * as React from "react";
import { cn } from "@/lib/cn";

type Tone = "neutral" | "info" | "warn" | "success" | "danger" | "brand";

const NODE: Record<Tone, string> = {
  neutral: "bg-ink-100 text-ink-600 ring-ink-200",
  info: "bg-info-50 text-info-700 ring-info-200",
  warn: "bg-warning-50 text-warning-700 ring-warning-200",
  success: "bg-success-50 text-success-700 ring-success-200",
  danger: "bg-danger-50 text-danger-700 ring-danger-200",
  brand: "bg-brand-50 text-brand-700 ring-brand-200",
};

export interface TimelineEntry {
  id: string;
  title: React.ReactNode;
  time?: React.ReactNode;
  description?: React.ReactNode;
  actor?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: Tone;
}

export function Timeline({ items, className }: { items: TimelineEntry[]; className?: string }) {
  return (
    <ol className={cn("relative", className)}>
      {items.map((item, i) => {
        const last = i === items.length - 1;
        return (
          <li key={item.id} className="relative flex gap-3.5 pb-5 last:pb-0">
            {!last && <span aria-hidden="true" className="absolute bottom-0 left-[0.9375rem] top-8 w-px bg-line" />}
            <span
              aria-hidden="true"
              className={cn(
                "relative z-10 flex h-[1.875rem] w-[1.875rem] shrink-0 items-center justify-center rounded-full ring-1 ring-inset [&>svg]:h-3.5 [&>svg]:w-3.5",
                NODE[item.tone ?? "neutral"]
              )}
            >
              {item.icon ?? <span className="h-1.5 w-1.5 rounded-full bg-current" />}
            </span>
            <div className="min-w-0 flex-1 pt-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                <p className="min-w-0 text-base font-medium text-foreground [overflow-wrap:anywhere]">{item.title}</p>
                {item.time && <p className="tabular text-sm text-muted">{item.time}</p>}
              </div>
              {item.description && (
                <div className="mt-1.5 rounded-md border border-line bg-ink-50 px-3 py-2 text-[0.9375rem] text-ink-700 [overflow-wrap:anywhere]">
                  {item.description}
                </div>
              )}
              {item.actor && <p className="mt-1 text-sm text-muted">{item.actor}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
