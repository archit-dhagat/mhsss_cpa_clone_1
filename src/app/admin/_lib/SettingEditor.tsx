"use client";

import * as React from "react";
import { ConfirmAction } from "@/components/staff/ConfirmAction";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { SettingUnit } from "@/lib/settings-defs";

/** Plain data for one editable setting row (server → client). */
export interface SettingRowData {
  id: string;
  section: string;
  label: string;
  value: number;
  valueText: string;
  unit: SettingUnit;
  /** Ratio rows: the number is children per adult. */
  ratio: boolean;
  min: number;
  max: number;
  illustrative: boolean;
  /** The setting can carry "Confirmed by the CPA". */
  confirmable: boolean;
  effect: string;
  lastChange: { at: string; by: string | null } | null;
}

const UNIT_LABEL: Record<SettingUnit, string> = {
  gyd: "G$",
  months: "months",
  sqft: "sq ft",
  children: "children",
};

async function putJson(url: string, body: unknown): Promise<{ ok: true; data: any } | { ok: false; error: string }> {
  try {
    const res = await fetch(url, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const fallback =
        res.status === 401 ? "Your session has ended. Sign in again." : res.status === 403 ? "You do not have access to this action." : `Request failed (${res.status})`;
      return { ok: false, error: typeof data?.error === "string" ? data.error : fallback };
    }
    return { ok: true, data };
  } catch {
    return { ok: false, error: "Could not reach the server. Check your connection and try again." };
  }
}

export function SettingEditor({ s }: { s: SettingRowData }) {
  const base = `setting-${s.id.replace(/\./g, "-")}`;
  const [value, setValue] = React.useState(String(s.value));
  const [reason, setReason] = React.useState("");
  const [confirmed, setConfirmed] = React.useState(!s.illustrative);

  const n = Number(value);
  const validNumber = value.trim() !== "" && Number.isInteger(n) && n >= s.min && n <= s.max;
  const changed = n !== s.value || (s.confirmable && confirmed === s.illustrative);
  const validReason = reason.trim().length >= 5 && reason.trim().length <= 500;

  return (
    <ConfirmAction
      label="Edit"
      variant="secondary"
      size="sm"
      title={s.label}
      description={s.section}
      confirmLabel="Save change"
      successMessage={`${s.label} updated`}
      canConfirm={validNumber && validReason && changed}
      onOpenChange={(open) => {
        if (open) {
          setValue(String(s.value));
          setReason("");
          setConfirmed(!s.illustrative);
        }
      }}
      onConfirm={() =>
        putJson("/api/admin/settings", {
          id: s.id,
          value: n,
          reason: reason.trim(),
          ...(s.confirmable ? { confirmed } : {}),
        })
      }
      testId={`edit-${base}`}
    >
      <Field
        label={s.ratio ? "Children per adult" : `New value (${UNIT_LABEL[s.unit]})`}
        htmlFor={`${base}-value`}
        required
        error={value.trim() !== "" && !validNumber ? `A whole number from ${s.min} to ${s.max}.` : undefined}
      >
        <Input
          id={`${base}-value`}
          type="number"
          inputMode="numeric"
          min={s.min}
          max={s.max}
          step={1}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </Field>
      <Field label="Reason" htmlFor={`${base}-reason`} required>
        <Textarea id={`${base}-reason`} rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
      </Field>
      <p className="rounded-md bg-ink-50 px-3 py-2.5 text-[0.9375rem] text-ink-700">{s.effect}</p>
      {s.confirmable && (
        <label htmlFor={`${base}-confirmed`} className="flex items-center gap-3 text-base text-foreground">
          <Checkbox id={`${base}-confirmed`} checked={confirmed} onCheckedChange={(v) => setConfirmed(v === true)} />
          Confirmed by the CPA
        </label>
      )}
    </ConfirmAction>
  );
}
