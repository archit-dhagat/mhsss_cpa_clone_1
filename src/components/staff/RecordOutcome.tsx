"use client";

import * as React from "react";
import { ClipboardCheck, Lock } from "lucide-react";
import { Label, RequiredLegend } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmAction } from "@/components/staff/ConfirmAction";
import { Choice } from "@/components/staff/Choice";
import { OUTCOME_LABEL, type AssessmentOutcome } from "@/lib/standards";
import { unmarkedMessage } from "@/lib/assessment-areas";
import { InfoTip } from "@/components/ui/InfoTip";

type Post = { ok: true; data: any } | { ok: false; error: string };

/** Record a Performance Monitoring Assessment outcome: passed / compliance notice / failed. */
export function RecordOutcome({
  onSubmit,
  suggested,
  testId = "act-record-outcome",
  areas,
}: {
  onSubmit: (body: object) => Promise<Post>;
  suggested?: AssessmentOutcome;
  testId?: string;
  /** Minimum Standards area counts. When given and not all marked, Passed is not offered (the server enforces it too). */
  areas?: { total: number; satisfactory: number; withNotes: number };
}) {
  const unmarked = areas ? Math.max(0, areas.total - areas.satisfactory) : 0;
  const passBlocked = unmarked > 0;
  const initial = passBlocked && suggested === "PASSED" ? "" : suggested ?? "";
  const [outcome, setOutcome] = React.useState<AssessmentOutcome | "">(initial);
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
          setOutcome(initial);
          setNote("");
        }
      }}
    >
      <RequiredLegend />
      {areas && (
        <p className="text-base text-muted" data-testid="outcome-area-summary">
          {areas.satisfactory} of {areas.total} areas satisfactory
          {areas.withNotes > 0 ? `, ${areas.withNotes} with notes` : ""}
        </p>
      )}
      <Choice
        label="Outcome"
        required
        name="outcome"
        value={outcome}
        onChange={(v) => setOutcome(v as AssessmentOutcome)}
        options={[
          ...(passBlocked ? [] : [{ value: "PASSED", label: OUTCOME_LABEL.PASSED, tone: "success" as const }]),
          { value: "PASSED_WITH_DEFICIENCIES", label: OUTCOME_LABEL.PASSED_WITH_DEFICIENCIES, tone: "warn" },
          { value: "FAILED", label: OUTCOME_LABEL.FAILED, tone: "danger" },
        ]}
      />
      {passBlocked && (
        <p className="flex items-center gap-1.5 text-base text-muted" data-testid="outcome-passed-blocked">
          <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
          {OUTCOME_LABEL.PASSED} not available: {unmarkedMessage(unmarked)}
          <InfoTip label="Why Passed is not available">
            Mark every Minimum Standards area satisfactory to record a pass. Findings do not block the mark.
          </InfoTip>
        </p>
      )}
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
