"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { RequiredMark } from "@/components/ui/label";
import { InfoTip } from "@/components/ui/InfoTip";
import { REGIONS } from "@/lib/guyana";
import { cn } from "@/lib/cn";

/** Multi-select of the ten regions, as a two-column checkbox grid. */
export function RegionPicker({
  value,
  onChange,
  idPrefix,
  error,
  compact,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  idPrefix: string;
  error?: string | null;
  /** Narrow layout for dialogs: number and name, smaller text. */
  compact?: boolean;
}) {
  const all = value.length === REGIONS.length;
  const toggle = (id: string, on: boolean) =>
    onChange(on ? REGIONS.map((r) => r.id).filter((r) => r === id || value.includes(r)) : value.filter((r) => r !== id));

  return (
    <fieldset aria-describedby={error ? `${idPrefix}-error` : undefined}>
      <legend className="mb-1.5 flex w-full items-center gap-1 text-base font-medium text-foreground">
        <span>
          Regions
          <RequiredMark />
        </span>
        <InfoTip label="About: Regions">
          Officers and inspectors see and act on cases only in the regions they cover. Inspectors appear in the
          assessment scheduling list for these regions.
        </InfoTip>
        <button
          type="button"
          className="ml-auto text-[0.9375rem] font-medium text-brand-700 underline-offset-4 hover:underline"
          onClick={() => onChange(all ? [] : REGIONS.map((r) => r.id))}
        >
          {all ? "Clear all" : "Select all"}
        </button>
      </legend>
      <div className="grid gap-x-6 gap-y-1 rounded-md border border-line px-4 py-3 sm:grid-cols-2">
        {REGIONS.map((r) => {
          const id = `${idPrefix}-${r.id}`;
          return (
            <label key={r.id} htmlFor={id} className={cn("flex cursor-pointer items-center gap-3 text-base", compact ? "min-h-[2.25rem]" : "min-h-[2.5rem]")}>
              <Checkbox id={id} checked={value.includes(r.id)} onCheckedChange={(c) => toggle(r.id, c === true)} />
              {compact ? (
                <span className="flex text-[0.9375rem]">
                  <span className="tabular w-7 shrink-0 font-medium">{r.number}</span>
                  <span>{r.name}</span>
                </span>
              ) : (
                <span>
                  <span className="tabular font-medium">Region {r.number}</span>
                  <span className="text-muted"> · {r.name}</span>
                </span>
              )}
            </label>
          );
        })}
      </div>
      {error && (
        <p id={`${idPrefix}-error`} role="alert" className="mt-1.5 text-[0.9375rem] font-medium text-danger-700">
          {error}
        </p>
      )}
    </fieldset>
  );
}
