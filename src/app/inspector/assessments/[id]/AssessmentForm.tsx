"use client";

import * as React from "react";
import { CheckCircle2, Plus, Trash2, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { InfoTip } from "@/components/ui/InfoTip";
import { Label, RequiredLegend } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmAction, postJson } from "@/components/staff/ConfirmAction";
import { Choice } from "@/components/staff/Choice";
import { RecordOutcome } from "@/components/staff/RecordOutcome";
import {
  FINDING_LEVEL,
  OUTCOME_LABEL,
  STANDARD_AREAS,
  findingLevelLabel,
  suggestOutcome,
  type StandardArea,
} from "@/lib/standards";

export interface FindingLite {
  id: string;
  indicatorCode: string;
  description: string;
  severity: string;
}

/** Findings by Minimum Standards area, then the outcome. */
export function AssessmentForm({
  inspectionId,
  findings,
  readOnly,
}: {
  inspectionId: string;
  findings: FindingLite[];
  readOnly: boolean;
}) {
  const suggested = suggestOutcome(findings);
  const known = new Set(STANDARD_AREAS.map((a) => a.code));
  const other = findings.filter((f) => !known.has(f.indicatorCode));

  return (
    <div className="space-y-6">
      <section aria-labelledby="areas-heading" className="card overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4 sm:px-6">
          <h2 id="areas-heading" className="flex items-center gap-1 text-lg font-semibold">
            Minimum Standards
            <InfoTip label="About the standards list">
              Areas from the Early Childhood Development Minimum Service Standards. This list is illustrative and is to be
              confirmed with the CPA.
            </InfoTip>
          </h2>
          <span className="text-sm text-muted">
            {findings.length} finding{findings.length === 1 ? "" : "s"}
          </span>
        </div>
        <ul className="divide-y divide-line">
          {STANDARD_AREAS.map((area) => (
            <AreaRow
              key={area.code}
              area={area}
              inspectionId={inspectionId}
              findings={findings.filter((f) => f.indicatorCode === area.code)}
              readOnly={readOnly}
            />
          ))}
          {other.length > 0 && (
            <li className="px-5 py-4 sm:px-6">
              <p className="text-base font-semibold">Other</p>
              <FindingList inspectionId={inspectionId} findings={other} readOnly={readOnly} />
            </li>
          )}
        </ul>
      </section>

      {!readOnly && (
        <section aria-labelledby="outcome-heading" className="card border-l-4 border-l-primary">
          <div className="card-body flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 id="outcome-heading" className="text-lg font-semibold">
                Outcome
              </h2>
              <p className="mt-1 text-base text-muted">Suggested: {OUTCOME_LABEL[suggested]}</p>
            </div>
            <RecordOutcome suggested={suggested} onSubmit={(b) => postJson(`/api/inspections/${inspectionId}`, b)} />
          </div>
        </section>
      )}
    </div>
  );
}

function AreaRow({
  area,
  inspectionId,
  findings,
  readOnly,
}: {
  area: StandardArea;
  inspectionId: string;
  findings: FindingLite[];
  readOnly: boolean;
}) {
  const [level, setLevel] = React.useState<"MINOR" | "SERIOUS" | "">("");
  const [text, setText] = React.useState("");
  const ok = findings.length === 0;

  return (
    <li className="px-5 py-4 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-2">
          {ok ? (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-success-600" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-5 w-5 shrink-0 text-warning-600" aria-hidden="true" />
          )}
          <p className="text-base font-semibold text-foreground">{area.label}</p>
          <InfoTip label={`What to check: ${area.label}`}>
            <ul className="list-disc space-y-1 pl-5">
              {area.examples.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </InfoTip>
          <span className="sr-only">{ok ? "No findings" : `${findings.length} findings`}</span>
        </div>
        {!readOnly && (
          <ConfirmAction
            testId={`add-finding-${area.code}`}
            label="Add finding"
            icon={<Plus aria-hidden="true" />}
            variant="secondary"
            size="sm"
            title={area.label}
            confirmLabel="Save finding"
            canConfirm={!!level && text.trim().length > 1}
            successMessage="Finding saved"
            onConfirm={() => {
              const l = FINDING_LEVEL[level as "MINOR" | "SERIOUS"];
              return postJson(`/api/inspections/${inspectionId}/findings`, {
                indicatorCode: area.code,
                description: text.trim(),
                severity: l.severity,
                correctable: l.correctable,
              });
            }}
            onOpenChange={(o) => {
              if (o) {
                setLevel("");
                setText("");
              }
            }}
          >
            <RequiredLegend />
            <Choice
              label="Level"
              required
              name={`level-${area.code}`}
              value={level}
              onChange={(v) => setLevel(v as "MINOR" | "SERIOUS")}
              options={[
                { value: "MINOR", label: FINDING_LEVEL.MINOR.label, tone: "warn" },
                { value: "SERIOUS", label: FINDING_LEVEL.SERIOUS.label, tone: "danger" },
              ]}
            />
            <div>
              <Label htmlFor={`finding-${area.code}`} required>
                What was found
              </Label>
              <Textarea id={`finding-${area.code}`} rows={3} aria-required="true" value={text} onChange={(e) => setText(e.target.value)} />
            </div>
          </ConfirmAction>
        )}
      </div>
      {findings.length > 0 && <FindingList inspectionId={inspectionId} findings={findings} readOnly={readOnly} />}
    </li>
  );
}

function FindingList({ inspectionId, findings, readOnly }: { inspectionId: string; findings: FindingLite[]; readOnly: boolean }) {
  async function remove(id: string): Promise<{ ok: true; data: any } | { ok: false; error: string }> {
    try {
      const res = await fetch(`/api/inspections/${inspectionId}/findings/${id}`, { method: "DELETE" });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) return { ok: false, error: j.error || `Could not remove the finding (${res.status})` };
      return { ok: true, data: j };
    } catch {
      return { ok: false, error: "Could not reach the server. Check your connection and try again." };
    }
  }

  return (
    <ul className="mt-3 space-y-2">
      {findings.map((f) => (
        <li key={f.id} className="flex flex-col gap-2 rounded-md border border-line bg-ink-50 px-3 py-2.5 sm:flex-row sm:items-start">
          <div className="min-w-0 flex-1">
            <Badge tone={f.severity === "C" || f.severity === "D" ? "danger" : "warn"} size="sm">
              {findingLevelLabel(f.severity)}
            </Badge>
            <p className="mt-1 text-base text-ink-700">{f.description}</p>
          </div>
          {!readOnly && (
            <ConfirmAction
              label="Remove"
              icon={<Trash2 aria-hidden="true" />}
              variant="ghost"
              size="sm"
              title="Remove this finding?"
              description={f.description}
              confirmLabel="Remove finding"
              successMessage="Finding removed"
              onConfirm={() => remove(f.id)}
            />
          )}
        </li>
      ))}
    </ul>
  );
}
