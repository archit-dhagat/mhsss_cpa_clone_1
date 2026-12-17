"use client";

import * as React from "react";
import * as LabelPrimitive from "@radix-ui/react-label";
import { cn } from "@/lib/cn";
import { InfoTip } from "./InfoTip";

/** The red asterisk used on every required field and in the legend. */
export function RequiredMark() {
  return (
    <>
      <span aria-hidden="true" className="ml-0.5 font-semibold text-danger-700">
        *
      </span>
      <span className="sr-only"> (required)</span>
    </>
  );
}

export const Label = React.forwardRef<
  React.ElementRef<typeof LabelPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root> & {
    optional?: boolean;
    /** Shows a red asterisk (and "required" for screen readers) after the text. */
    required?: boolean;
  }
>(({ className, children, optional, required, ...props }, ref) => (
  <LabelPrimitive.Root
    ref={ref}
    className={cn(
      "mb-1.5 flex items-baseline gap-2 text-base font-medium text-foreground peer-disabled:opacity-60",
      className
    )}
    {...props}
  >
    {required ? (
      <span>
        {children}
        <RequiredMark />
      </span>
    ) : (
      children
    )}
    {optional && !required && <span className="text-sm font-normal text-muted">Optional</span>}
  </LabelPrimitive.Root>
));
Label.displayName = "Label";

/** "Fields marked * are required", shown once at the top of a form or step. */
export function RequiredLegend({ className }: { className?: string }) {
  return (
    <p className={cn("text-sm text-muted", className)}>
      Fields marked{" "}
      <span aria-hidden="true" className="font-semibold text-danger-700">
        *
      </span>
      <span className="sr-only">with an asterisk</span> are required
    </p>
  );
}

/**
 * Label + control + error, wired for assistive tech. Extra explanation goes
 * in `info`, which shows an "i" button beside the label instead of helper text.
 *
 * `required` shows the red asterisk and sets `aria-required` on the child
 * whose `id` equals `htmlFor`. It does not add the native `required`
 * attribute (forms validate in code and show their own messages); for a
 * control wrapped in other markup, set `aria-required` on it yourself.
 */
export function Field({
  label,
  htmlFor,
  info,
  error,
  optional,
  required,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  /** Shown in a popover from the "i" button beside the label. */
  info?: React.ReactNode;
  error?: React.ReactNode;
  optional?: boolean;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const control =
    required && React.isValidElement<{ id?: string; "aria-required"?: unknown }>(children) &&
    children.props.id === htmlFor &&
    children.props["aria-required"] === undefined
      ? React.cloneElement(children, { "aria-required": true })
      : children;

  return (
    <div className={className}>
      <div className="flex items-center gap-1">
        <Label htmlFor={htmlFor} optional={optional} required={required} className={info ? "mb-0" : undefined}>
          {label}
        </Label>
        {info && <InfoTip label={`About: ${label}`}>{info}</InfoTip>}
      </div>
      {info && <div className="h-1.5" />}
      {control}
      {error && (
        <p id={`${htmlFor}-error`} role="alert" className="mt-1.5 text-[0.9375rem] font-medium text-danger-700">
          {error}
        </p>
      )}
    </div>
  );
}
