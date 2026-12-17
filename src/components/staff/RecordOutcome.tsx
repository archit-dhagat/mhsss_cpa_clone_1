"use client";

import * as React from "react";
import { ClipboardCheck } from "lucide-react";
import { Label, RequiredLegend } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmAction } from "@/components/staff/ConfirmAction";
import { Choice } from "@/components/staff/Choice";
import { OUTCOME_LABEL, type AssessmentOutcome } from "@/lib/standards";

type Post = { ok: true; data: any } | { ok: false; error: string };

/** Record a Performance Monitoring Assessment outcome: passed / compliance notice / failed. */
export function RecordOutcome({
  onSubmit,
  suggested,
  testId = "act-record-outcome",
}: {
  onSubmit: (body: object) => Promise<Post>;
  suggested?: AssessmentOutcome;
  testId?: string;
}) {
  const [outcome, setOutcome] = React.useState<AssessmentOutcome | "">(suggested ?? "");
  const [note, setNote] = React.useState("");
  return (
    <ConfirmAction
      testId={testId}
      label="Record outcome"
      icon={<ClipboardCheck aria-hidden="true" />}
      title="Record assessment outcome"
      confirmLabel="Save outcome"
      variant="primary"
      canConfirm={!!outcome && (outcome === "PASSED" || note.trim().length > 1)}
      successMessage={() => `Outcome recorded: ${outcome ? OUTCOME_LABEL[outcome].toLowerCase() : ""}`}
      onConfirm={() => onSubmit({ outcome, note: note.trim() || undefined })}
      onOpenChange={(o) => {
        if (o) {
          setOutcome(suggested ?? "");
          setNote("");
        }
      }}
    >
      <RequiredLegend />
      <Choice
        label="Outcome"
        required
        name="outcome"
        value={outcome}
        onChange={(v) => setOutcome(v as AssessmentOutcome)}
        options={[
          { value: "PASSED", label: OUTCOME_LABEL.PASSED, tone: "success" },
          { value: "PASSED_WITH_DEFICIENCIES", label: OUTCOME_LABEL.PASSED_WITH_DEFICIENCIES, tone: "warn" },
          { value: "FAILED", label: OUTCOME_LABEL.FAILED, tone: "danger" },
        ]}
      />
      {outcome === "FAILED" && (
        <p className="rounded-md border border-danger-200 bg-danger-50 px-3 py-2.5 text-base text-danger-700">
          A failed assessment refuses the application. This cannot be undone.
        </p>
      )}
      <div>
        <Label
          htmlFor="outcome-note"
          optional={outcome === "PASSED" || outcome === ""}
          required={outcome !== "PASSED" && outcome !== ""}
        >
          Note
        </Label>
        <Textarea id="outcome-note" rows={3} aria-required={outcome !== "PASSED" && outcome !== ""} value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
    </ConfirmAction>
  );
}
