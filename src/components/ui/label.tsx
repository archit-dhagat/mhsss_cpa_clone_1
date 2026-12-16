"use client";

import * as React from "react";
import * as LabelPrimitive from "@radix-ui/react-label";
import { cn } from "@/lib/cn";
import { InfoTip } from "./InfoTip";

export const Label = React.forwardRef<
  React.ElementRef<typeof LabelPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root> & { optional?: boolean }
>(({ className, children, optional, ...props }, ref) => (
  <LabelPrimitive.Root
    ref={ref}
    className={cn(
      "mb-1.5 flex items-baseline gap-2 text-base font-medium text-foreground peer-disabled:opacity-60",
      className
    )}
    {...props}
  >
    {children}
    {optional && <span className="text-sm font-normal text-muted">Optional</span>}
  </LabelPrimitive.Root>
));
Label.displayName = "Label";

/**
 * Label + control + error, wired for assistive tech. Extra explanation goes
 * in `info`, which shows an "i" button beside the label instead of helper text.
 */
export function Field({
  label,
  htmlFor,
  info,
  error,
  optional,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  /** Shown in a popover from the "i" button beside the label. */
  info?: React.ReactNode;
  error?: React.ReactNode;
  optional?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <div className="flex items-center gap-1">
        <Label htmlFor={htmlFor} optional={optional} className={info ? "mb-0" : undefined}>
          {label}
        </Label>
        {info && <InfoTip label={`About: ${label}`}>{info}</InfoTip>}
      </div>
      {info && <div className="h-1.5" />}
      {children}
      {error && (
        <p id={`${htmlFor}-error`} role="alert" className="mt-1.5 text-[0.9375rem] font-medium text-danger-700">
          {error}
        </p>
      )}
    </div>
  );
}
