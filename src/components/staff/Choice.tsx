"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { RequiredMark } from "@/components/ui/label";

type Tone = "success" | "warn" | "danger" | "neutral";

const SELECTED: Record<Tone, string> = {
  success: "border-success-600 bg-success-50 text-success-700",
  warn: "border-warning-600 bg-warning-50 text-warning-700",
  danger: "border-danger-600 bg-danger-50 text-danger-700",
  neutral: "border-primary bg-brand-50 text-brand-700",
};

/** Large radio buttons (48px) for a short list of choices. */
export function Choice({
  label,
  name,
  value,
  onChange,
  options,
  required,
}: {
  label: string;
  /** Red asterisk after the legend. */
  required?: boolean;
  name: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string; tone?: Tone }[];
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-base font-medium text-foreground">
        {label}
        {required && <RequiredMark />}
      </legend>
      <div className={cn("grid gap-2", options.length === 3 ? "sm:grid-cols-3" : "grid-cols-2")}>
        {options.map((o) => {
          const on = value === o.value;
          return (
            <label
              key={o.value}
              className={cn(
                "flex min-h-[3rem] cursor-pointer items-center justify-center gap-2 rounded-md border px-3 py-2 text-base font-medium transition-colors",
                "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[rgb(var(--ring))]",
                on ? SELECTED[o.tone ?? "neutral"] : "border-line-strong bg-surface text-foreground hover:bg-ink-50"
              )}
            >
              <input
                type="radio"
                name={name}
                value={o.value}
                checked={on}
                onChange={() => onChange(o.value)}
                className="sr-only"
              />
              {on && <Check className="h-4 w-4" aria-hidden="true" />}
              {o.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
