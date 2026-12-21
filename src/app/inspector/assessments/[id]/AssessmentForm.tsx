"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Circle, Plus, Trash2, AlertTriangle, Undo2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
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
import { areaState, areaSummary, type AreaState } from "@/lib/assessment-areas";

export interface FindingLite {
  id: string;
  indicatorCode: string;
  description: string;
  severity: string;
}

export interface AreaMarkLite {
  areaCode: string;
  note: string | null;
}

/** Findings by Minimum Standards area, then the outcome. */
export function AssessmentForm({
  inspectionId,
  findings,
  marks,
  readOnly,
}: {
  inspectionId: string;
  findings: FindingLite[];
  marks: AreaMarkLite[];
  readOnly: boolean;
}) {
  const suggested = suggestOutcome(findings);
  const summary = areaSummary(marks, findings);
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
          <span className="text-sm text-muted" data-testid="area-summary">
            {summary.satisfactory} of {summary.total} satisfactory · {findings.length} finding{findings.length === 1 ? "" : "s"}
          </span>
        </div>
        <ul className="divide-y divide-line">
          {STANDARD_AREAS.map((area) => (
            <AreaRow
              key={area.code}
              area={area}
              inspectionId={inspectionId}
              findings={findings.filter((f) => f.indicatorCode === area.code)}
              mark={marks.find((m) => m.areaCode === area.code) ?? null}
              state={areaState(area.code, marks, findings)}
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
            <RecordOutcome suggested={suggested} areas={summary} onSubmit={(b) => postJson(`/api/inspections/${inspectionId}`, b)} />
          </div>
        </section>
      )}
    </div>
  );
}

const STATE_TEXT: Record<AreaState, string> = {
  NOT_CHECKED: "Not checked",
  SATISFACTORY: "Satisfactory",
  SATISFACTORY_WITH_NOTES: "Satisfactory with notes",
  FINDING: "Finding recorded",
};

function StateMarker({ state }: { state: AreaState }) {
  if (state === "SATISFACTORY" || state === "SATISFACTORY_WITH_NOTES") {
    return <CheckCircle2 className="h-5 w-5 shrink-0 text-success-600" aria-hidden="true" />;
  }
  if (state === "FINDING") return <AlertTriangle className="h-5 w-5 shrink-0 text-warning-600" aria-hidden="true" />;
  return <Circle className="h-5 w-5 shrink-0 text-ink-400" aria-hidden="true" />;
}

function AreaRow({
  area,
  inspectionId,
  findings,
  mark,
  state,
  readOnly,
}: {
  area: StandardArea;
  inspectionId: string;
  findings: FindingLite[];
  mark: AreaMarkLite | null;
  state: AreaState;
  readOnly: boolean;
}) {
  const router = useRouter();
  const [level, setLevel] = React.useState<"MINOR" | "SERIOUS" | "">("");
  const [text, setText] = React.useState("");
  const [markNote, setMarkNote] = React.useState("");
  const [undoing, setUndoing] = React.useState(false);
  const serious = findings.some((f) => f.severity === "C" || f.severity === "D");

  async function undo() {
    setUndoing(true);
    try {
      const res = await fetch(`/api/inspections/${inspectionId}/areas`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ areaCode: area.code }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(typeof j.error === "string" ? j.error : `Could not undo the mark (${res.status})`);
        return;
      }
      toast.success("Mark removed");
      router.refresh();
    } catch {
      toast.error("Could not reach the server. Check your connection and try again.");
    } finally {
      setUndoing(false);
    }
  }

  return (
    <li className="px-5 py-4 sm:px-6" data-testid={`area-${area.code}`} data-state={state}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-2">
          <StateMarker state={state} />
          <p className="text-base font-semibold text-foreground">{area.label}</p>
          <InfoTip label={`What to check: ${area.label}`}>
            <ul className="list-disc space-y-1 pl-5">
              {area.examples.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </InfoTip>
          {state === "SATISFACTORY_WITH_NOTES" && (
            <Badge tone="neutral" size="sm">
              {findings.length} note{findings.length === 1 ? "" : "s"}
            </Badge>
          )}
          <span className="sr-only">{STATE_TEXT[state]}</span>
        </div>
        {!readOnly && (
          <div className="flex flex-wrap gap-2">
          {mark ? (
            <Button variant="ghost" size="sm" onClick={undo} loading={undoing} data-testid={`unmark-${area.code}`}>
              <Undo2 aria-hidden="true" />
              Undo
            </Button>
          ) : (
            <ConfirmAction
              testId={`mark-ok-${area.code}`}
              label="Mark satisfactory"
              icon={<CheckCircle2 aria-hidden="true" />}
              variant="secondary"
              size="sm"
              title={area.label}
              confirmLabel="Mark satisfactory"
              canConfirm={markNote.length <= 500}
              successMessage="Marked satisfactory"
              onConfirm={() =>
                postJson(`/api/inspections/${inspectionId}/areas`, {
                  areaCode: area.code,
                  note: markNote.trim() || undefined,
                })
              }
              onOpenChange={(o) => {
                if (o) setMarkNote("");
              }}
            >
              {findings.length > 0 && (
                <ul className="space-y-1.5">
                  {findings.map((f) => (
                    <li key={f.id} className="flex items-start gap-2 text-base text-ink-700">
                      <Badge tone={f.severity === "C" || f.severity === "D" ? "danger" : "warn"} size="sm">
                        {findingLevelLabel(f.severity)}
                      </Badge>
                      <span className="min-w-0 break-words">{f.description}</span>
                    </li>
                  ))}
                </ul>
              )}
              {serious && (
                <p className="flex items-center gap-2 rounded-md border border-danger-200 bg-danger-50 px-3 py-2.5 text-base text-danger-700">
                  <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
                  This area has a serious finding
                </p>
              )}
              <div>
                <Label htmlFor={`mark-note-${area.code}`} optional>
                  Note
                </Label>
                <Textarea
                  id={`mark-note-${area.code}`}
                  rows={2}
                  maxLength={500}
                  value={markNote}
                  onChange={(e) => setMarkNote(e.target.value)}
                />
              </div>
            </ConfirmAction>
          )}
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
          </div>
        )}
      </div>
      {mark?.note && <p className="mt-2 pl-7 text-base text-muted">{mark.note}</p>}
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
