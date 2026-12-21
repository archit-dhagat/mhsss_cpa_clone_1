"use client";

import * as React from "react";
import { Pencil } from "lucide-react";
import { Label, RequiredLegend } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ConfirmAction, postJson } from "@/components/staff/ConfirmAction";
import { Choice } from "@/components/staff/Choice";
import { agencyLabel, resultLabel, validateChange, NOTHING_CHANGED, type CheckState } from "@/lib/external-checks";

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Correct a recorded external check result. A reason is required and the change is audited. */
export function ChangeCheckResult({
  applicationId,
  agency,
  current,
}: {
  applicationId: string;
  agency: string;
  current: CheckState;
}) {
  const [result, setResult] = React.useState(current.status);
  const [date, setDate] = React.useState(current.completedOn ?? today());
  const [reference, setReference] = React.useState(current.reference ?? "");
  const [reason, setReason] = React.useState("");
  const [notes, setNotes] = React.useState(current.notes ?? "");
  const id = (s: string) => `change-${agency}-${s}`;

  function reset(open: boolean) {
    if (open) {
      setResult(current.status);
      setDate(current.completedOn ?? today());
      setReference(current.reference ?? "");
      setReason("");
      setNotes(current.notes ?? "");
    }
  }

  const next = { result, checkedOn: date, reference, reason, notes };
  const error = validateChange(current, next);
  const noteMissing = result === "FAILED" && notes.trim().length <= 1;
  const label = agencyLabel(agency);

  return (
    <ConfirmAction
      testId={`change-check-${agency}`}
      label="Change result"
      icon={<Pencil aria-hidden="true" />}
      variant="secondary"
      size="sm"
      title={`Change ${label} result`}
      confirmLabel="Save change"
      canConfirm={!!date && error === null}
      successMessage={`${label} result changed`}
      onConfirm={() =>
        postJson(`/api/applications/${applicationId}/checks`, {
          mode: "change",
          agency,
          result,
          checkedOn: date,
          reference: reference.trim(),
          reason: reason.trim(),
          notes: notes.trim() || undefined,
        })
      }
      onOpenChange={reset}
    >
      <RequiredLegend />
      <p className="flex items-center gap-2 text-base text-foreground">
        Current result
        <Badge tone={current.status === "PASSED" ? "success" : "danger"} dot>
          {resultLabel(current.status)}
        </Badge>
      </p>
      <Choice
        label="Result"
        name={id("result")}
        required
        value={result}
        onChange={(v) => setResult(v)}
        options={[
          { value: "PASSED", label: "Passed", tone: "success" },
          { value: "FAILED", label: "Failed", tone: "danger" },
        ]}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor={id("date")} required>
            Date of check
          </Label>
          <Input id={id("date")} type="date" aria-required="true" max={today()} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div>
          <Label htmlFor={id("ref")} optional>
            Certificate number
          </Label>
          <Input id={id("ref")} maxLength={80} value={reference} onChange={(e) => setReference(e.target.value)} />
        </div>
      </div>
      <div>
        <Label htmlFor={id("reason")} required>
          Reason for the change
        </Label>
        <Textarea id={id("reason")} rows={2} maxLength={500} aria-required="true" value={reason} onChange={(e) => setReason(e.target.value)} />
      </div>
      <div>
        <Label htmlFor={id("note")} optional={result !== "FAILED"} required={result === "FAILED"}>
          Note
        </Label>
        <Textarea
          id={id("note")}
          rows={2}
          maxLength={1000}
          aria-required={result === "FAILED"}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          aria-describedby={noteMissing ? id("note-error") : undefined}
          aria-invalid={noteMissing || undefined}
        />
        {noteMissing && (
          <p id={id("note-error")} className="mt-1.5 text-base text-danger-700">
            Add a note saying why the check failed.
          </p>
        )}
      </div>
      {reason.trim().length > 1 && error === NOTHING_CHANGED && (
        <p className="text-base text-muted">Change the result, date or certificate number to save.</p>
      )}
    </ConfirmAction>
  );
}
