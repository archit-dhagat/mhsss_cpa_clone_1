import * as React from "react";
import { cn } from "@/lib/cn";

/** A label / value pair for case summaries. */
export function Fact({
  label,
  children,
  icon,
  className,
}: {
  label: string;
  children: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="flex items-center gap-1.5 text-[0.9375rem] text-muted [&>svg]:h-4 [&>svg]:w-4">
        {icon}
        {label}
      </dt>
      <dd className="mt-0.5 break-words text-lg font-semibold text-foreground">{children}</dd>
    </div>
  );
}
