import * as React from "react";
import { Inbox } from "lucide-react";
import { cn } from "@/lib/cn";
import { InfoTip } from "./InfoTip";

export function EmptyState({
  icon,
  title,
  info,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: string;
  /** Explanation shown from an "i" button beside the title. */
  info?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-line-strong px-6 py-12 text-center",
        className
      )}
    >
      <div
        aria-hidden="true"
        className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-ink-100 text-muted [&>svg]:h-5 [&>svg]:w-5"
      >
        {icon ?? <Inbox />}
      </div>
      <p className="flex items-center gap-1 text-lg font-semibold text-foreground">
        {title}
        {info && <InfoTip label={`About: ${title}`} align="center">{info}</InfoTip>}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
