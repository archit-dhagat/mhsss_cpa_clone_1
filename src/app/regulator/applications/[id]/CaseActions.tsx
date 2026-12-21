"use client";

import * as React from "react";
import {
  AlertTriangle,
  Ban,
  CalendarPlus,
  FileQuestion,
  Flame,
  ScrollText,
  ShieldCheck,
  Stamp,
  XCircle,
  ArrowUpCircle,
  PlayCircle,
  Send,
} from "lucide-react";
import { Label, RequiredLegend } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmAction, postJson } from "@/components/staff/ConfirmAction";
import { Choice } from "@/components/staff/Choice";
import { RecordOutcome } from "@/components/staff/RecordOutcome";
import { fmtDateTime } from "@/lib/format";
import { AGENCY_LABEL } from "@/lib/standards";
import { openChecks } from "@/lib/external-checks";
import { Button } from "@/components/ui/button";
import { InfoTip } from "@/components/ui/InfoTip";

export interface CheckLite {
  agency: string;
  status: string;
}

export interface CaseActionsProps {
  applicationId: string;
  status: string;
  checks: CheckLite[];
  openAssessment: {
    id: string;
    scheduledFor: string;
    inspectorName: string | null;
    areas: { total: number; satisfactory: number; withNotes: number };
  } | null;
  licence: { licenseNumber: string; provisional: boolean; active: boolean } | null;
  inspectors: { id: string; name: string }[];
  provisionalMonths: number;
  /** Full licence validity in months (LICENCE.VALIDITY_MONTHS). */
  validityMonths: number;
  /** Plain-words reasons a licence cannot be issued yet (documents, fee). */
  issueBlockers: string[];
  /** Required documents not yet accepted. */
  unacceptedDocs: number;
  /** "Due", "Paid on …", "Not yet due" or "Not due". */
  feeText: string;
}


const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
/** Earliest value for a datetime-local input: the start of today. */
const todayStart = () => `${today()}T00:00`;
const nextWeekAt10 = () => {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  d.setHours(10, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T10:00`;
};

/** The case's next step: one primary action for the status, plus secondary and danger actions. */
export function CaseActions(p: CaseActionsProps) {
  const url = (path: string) => `/api/applications/${p.applicationId}/${path}`;
  const transition = (toStatus: string, note?: string, extra?: object) =>
    postJson(url("transition"), { toStatus, note, ...extra });

  const allPassed = p.checks.length > 0 && p.checks.every((c) => c.status === "PASSED");
  const hasLicence = !!p.licence && p.licence.active;
  const upgrading = !!p.licence?.provisional && p.licence.active;
  const blocked = p.issueBlockers.length > 0;
  const issueNote = blocked ? <Blockers items={p.issueBlockers} /> : null;
  const docsWarning =
    p.unacceptedDocs > 0 ? (
      <p className="flex items-start gap-2 rounded-md border border-warning-200 bg-warning-50 px-3 py-2.5 text-base text-warning-700">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        {p.unacceptedDocs === 1 ? "1 document not yet accepted" : `${p.unacceptedDocs} documents not yet accepted`}
      </p>
    ) : null;

  let heading = "";
  const primary: React.ReactNode[] = [];
  const secondary: React.ReactNode[] = [];
  const danger: React.ReactNode[] = [];

  switch (p.status) {
    case "SUBMITTED":
      heading = "New application";
      primary.push(
        <ConfirmAction
          key="start"
          testId="act-start-review"
          label="Start review"
          icon={<PlayCircle aria-hidden="true" />}
          title="Start review?"
          description="You will be the reviewing officer."
          successMessage="Review started"
          onConfirm={() => transition("UNDER_REVIEW", "Started review", { claimAsReviewer: true })}
        />
      );
      break;
    case "UNDER_REVIEW":
      heading = "Review documents";
      primary.push(
        <ConfirmAction
          key="checks"
          testId="act-send-checks"
          label="Send for Fire and health checks"
          icon={<Send aria-hidden="true" />}
          title="Send for external checks?"
          description="Guyana Fire Service and public health."
          confirmLabel="Send"
          successMessage="Sent for Fire Service and public health checks"
          onConfirm={() => transition("EXTERNAL_CHECKS", "Sent to Guyana Fire Service and public health for checks")}
        >
          {docsWarning}
        </ConfirmAction>
      );
      secondary.push(<RequestDocs key="docs" onConfirm={(n) => transition("DOCS_REQUESTED", n)} />);
      danger.push(<Refuse key="refuse" onConfirm={(n) => transition("REFUSED", n)} />);
      break;
    case "DOCS_REQUESTED":
      heading = "Waiting for the provider";
      // The status machine has no DOCS_REQUESTED -> REFUSED step: resume review first.
      secondary.push(
        <ConfirmAction
          key="resume"
          testId="act-resume-review"
          label="Resume review"
          icon={<PlayCircle aria-hidden="true" />}
          variant="secondary"
          title="Resume review?"
          description="Use this when the provider has sent what was asked for."
          successMessage="Review resumed"
          onConfirm={() => transition("UNDER_REVIEW", "Resumed review")}
        />
      );
      break;
    case "EXTERNAL_CHECKS":
      heading = allPassed ? "All checks passed" : "External checks";
      if (allPassed) {
        primary.push(
          <ConfirmAction
            key="register"
            testId="act-register"
            label="Register centre"
            icon={<Stamp aria-hidden="true" />}
            title="Register this centre?"
            description="Fire Service and public health checks have passed."
            confirmLabel="Register"
            successMessage="Centre registered"
            onConfirm={() => transition("REGISTERED", "Registered: external checks passed")}
          />
        );
        secondary.push(<RecordCheck key="check" checks={p.checks} onSubmit={(b) => postJson(url("checks"), b)} variant="secondary" />);
      } else {
        primary.push(<RecordCheck key="check" checks={p.checks} onSubmit={(b) => postJson(url("checks"), b)} variant="primary" />);
        secondary.push(<RequestDocs key="docs" onConfirm={(n) => transition("DOCS_REQUESTED", n)} />);
      }
      danger.push(<Refuse key="refuse" onConfirm={(n) => transition("REFUSED", n)} />);
      break;
    case "REGISTERED":
      heading = "Ready for assessment";
      primary.push(
        <ScheduleAssessment key="sched" inspectors={p.inspectors} onSubmit={(b) => postJson(url("inspect"), b)} />
      );
      break;
    case "ASSESSMENT_SCHEDULED":
      heading = p.openAssessment
        ? `Assessment ${fmtDateTime(p.openAssessment.scheduledFor)}${p.openAssessment.inspectorName ? ` · ${p.openAssessment.inspectorName}` : ""}`
        : "Assessment scheduled";
      if (p.openAssessment) {
        const id = p.openAssessment.id;
        primary.push(
          <RecordOutcome key="outcome" areas={p.openAssessment.areas} onSubmit={(b) => postJson(`/api/inspections/${id}`, b)} />
        );
      }
      break;
    case "ASSESSMENT_COMPLETE":
      heading = upgrading ? "Re-assessment passed" : "Assessment passed";
      primary.push(
        <ConfirmAction
          key="issue"
          testId="act-issue-full"
          label={upgrading ? "Upgrade to full licence" : "Issue licence"}
          icon={upgrading ? <ArrowUpCircle aria-hidden="true" /> : <ScrollText aria-hidden="true" />}
          title={upgrading ? "Upgrade to a full licence?" : "Issue a full licence?"}
          description={upgrading ? `Licence ${p.licence!.licenseNumber} becomes a full licence.` : `Valid for ${p.validityMonths} months.`}
          confirmLabel={upgrading ? "Upgrade" : "Issue licence"}
          canConfirm={!blocked}
          successMessage={(d) => (upgrading ? `Licence ${d.licenseNumber} upgraded` : `Licence ${d.licenseNumber} issued`)}
          onConfirm={() => postJson(url("issue"), { kind: "FULL" })}
        >
          {issueNote}
        </ConfirmAction>
      );
      if (!p.licence) secondary.push(<IssueProvisional key="prov" months={p.provisionalMonths} blockers={issueNote} canConfirm={!blocked} onConfirm={() => postJson(url("issue"), { kind: "PROVISIONAL" })} />);
      danger.push(<Refuse key="refuse" onConfirm={(n) => transition("REFUSED", n)} />);
      break;
    case "COMPLIANCE_NOTICE":
      heading = "Compliance notice";
      primary.push(
        <ScheduleAssessment key="sched" again inspectors={p.inspectors} onSubmit={(b) => postJson(url("inspect"), b)} />
      );
      if (!p.licence) secondary.push(<IssueProvisional key="prov" months={p.provisionalMonths} blockers={issueNote} canConfirm={!blocked} onConfirm={() => postJson(url("issue"), { kind: "PROVISIONAL" })} />);
      danger.push(<Refuse key="refuse" onConfirm={(n) => transition("REFUSED", n)} />);
      break;
    case "PROVISIONAL":
      heading = "Provisional licence";
      primary.push(
        <ScheduleAssessment key="sched" again inspectors={p.inspectors} onSubmit={(b) => postJson(url("inspect"), b)} />
      );
      danger.push(<Revoke key="revoke" onConfirm={(n) => transition("REVOKED", n)} />);
      break;
    case "LICENSED":
      heading = "Licensed";
      if (hasLicence) danger.push(<Revoke key="revoke" onConfirm={(n) => transition("REVOKED", n)} />);
      break;
    case "REFUSED":
      heading = "Application refused";
      break;
    case "REVOKED":
      heading = "Licence revoked";
      break;
    case "WITHDRAWN":
      heading = "Application withdrawn";
      break;
    default:
      heading = "No action";
  }

  const none = primary.length + secondary.length + danger.length === 0;
  const showFee = p.status === "ASSESSMENT_COMPLETE" || p.status === "COMPLIANCE_NOTICE";

  return (
    <section aria-labelledby="next-step" className="card border-l-4 border-l-primary">
      <div className="card-body">
        <p className="text-sm font-semibold uppercase tracking-[0.06em] text-muted">Next step</p>
        <h2 id="next-step" className="mt-1 text-xl font-semibold text-foreground">
          {heading}
        </h2>
        {showFee && (
          <p className="mt-1 text-base text-muted" data-testid="case-fee">
            Fee: {p.feeText}
          </p>
        )}
        {!none && (
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center [&>*]:w-full sm:[&>*]:w-auto">
            {primary}
            {secondary}
            {danger.length > 0 && <span className="hidden flex-1 sm:block" aria-hidden="true" />}
            {danger}
          </div>
        )}
      </div>
    </section>
  );
}

// ─────────────── Dialog actions ───────────────

type Post = { ok: true; data: any } | { ok: false; error: string };

function ReasonField({ id, value, onChange, label = "Reason" }: { id: string; value: string; onChange: (v: string) => void; label?: string }) {
  return (
    <div>
      <Label htmlFor={id} required>
        {label}
      </Label>
      <Textarea id={id} rows={3} aria-required="true" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function RequestDocs({ onConfirm }: { onConfirm: (note: string) => Promise<Post> }) {
  const [note, setNote] = React.useState("");
  return (
    <ConfirmAction
      testId="act-request-docs"
      label="Request documents"
      icon={<FileQuestion aria-hidden="true" />}
      variant="secondary"
      title="Request documents"
      confirmLabel="Send request"
      canConfirm={note.trim().length > 1}
      successMessage="Request sent to the provider"
      onConfirm={() => onConfirm(note.trim())}
      onOpenChange={(o) => !o && setNote("")}
    >
      <ReasonField id="docs-note" label="What is needed" value={note} onChange={setNote} />
    </ConfirmAction>
  );
}

function Refuse({ onConfirm }: { onConfirm: (note: string) => Promise<Post> }) {
  const [note, setNote] = React.useState("");
  return (
    <ConfirmAction
      testId="act-refuse"
      label="Refuse"
      icon={<XCircle aria-hidden="true" />}
      variant="danger"
      title="Refuse this application?"
      description="This cannot be undone."
      confirmLabel="Refuse application"
      canConfirm={note.trim().length > 1}
      successMessage="Application refused"
      onConfirm={() => onConfirm(note.trim())}
      onOpenChange={(o) => !o && setNote("")}
    >
      <ReasonField id="refuse-note" value={note} onChange={setNote} />
    </ConfirmAction>
  );
}

function Revoke({ onConfirm }: { onConfirm: (note: string) => Promise<Post> }) {
  const [note, setNote] = React.useState("");
  return (
    <ConfirmAction
      testId="act-revoke"
      label="Revoke licence"
      icon={<Ban aria-hidden="true" />}
      variant="danger"
      title="Revoke this licence?"
      description="The centre leaves the public directory. This cannot be undone."
      confirmLabel="Revoke licence"
      canConfirm={note.trim().length > 1}
      successMessage="Licence revoked"
      onConfirm={() => onConfirm(note.trim())}
      onOpenChange={(o) => !o && setNote("")}
    >
      <ReasonField id="revoke-note" value={note} onChange={setNote} />
    </ConfirmAction>
  );
}

/** Why a licence cannot be issued yet, shown inside the issue dialogs. */
function Blockers({ items }: { items: string[] }) {
  return (
    <div role="alert" className="rounded-md border border-warning-200 bg-warning-50 px-3 py-2.5 text-base text-warning-700" data-testid="issue-blockers">
      <p className="flex items-center gap-2 font-semibold">
        <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
        Not ready to issue
      </p>
      <ul className="mt-1 list-disc space-y-0.5 pl-7">
        {items.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  );
}

function IssueProvisional({
  months,
  onConfirm,
  blockers,
  canConfirm = true,
}: {
  months: number;
  onConfirm: () => Promise<Post>;
  blockers?: React.ReactNode;
  canConfirm?: boolean;
}) {
  return (
    <ConfirmAction
      testId="act-issue-provisional"
      label="Issue provisional licence"
      icon={<ShieldCheck aria-hidden="true" />}
      variant="secondary"
      title="Issue a provisional licence?"
      description={`Valid for up to ${months} months.`}
      confirmLabel="Issue provisional"
      canConfirm={canConfirm}
      successMessage={(d) => `Provisional licence ${d.licenseNumber} issued`}
      onConfirm={onConfirm}
    >
      {blockers}
    </ConfirmAction>
  );
}

function RecordCheck({
  checks,
  onSubmit,
  variant,
}: {
  checks: CheckLite[];
  onSubmit: (body: object) => Promise<Post>;
  variant: "primary" | "secondary";
}) {
  // Only checks still awaiting a result; a recorded result is corrected with "Change result".
  const agencies = openChecks(checks);
  const [agency, setAgency] = React.useState(agencies[0] ?? "");
  const [result, setResult] = React.useState<"PASSED" | "FAILED" | "">("");
  const [date, setDate] = React.useState(today());
  const [reference, setReference] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const noteMissing = result === "FAILED" && notes.trim().length <= 1;

  function reset(open: boolean) {
    if (open) {
      setAgency(agencies[0] ?? "");
      setResult("");
      setDate(today());
      setReference("");
      setNotes("");
    }
  }

  if (agencies.length === 0) {
    return (
      <span className="inline-flex items-center gap-1">
        <Button variant={variant} disabled data-testid="act-record-check">
          <Flame aria-hidden="true" />
          Record check result
        </Button>
        <InfoTip label="About recording check results">All checks recorded. Use Change result on a check to correct it.</InfoTip>
      </span>
    );
  }

  return (
    <ConfirmAction
      testId="act-record-check"
      label="Record check result"
      icon={<Flame aria-hidden="true" />}
      variant={variant}
      title="Record check result"
      confirmLabel="Save result"
      canConfirm={!!agency && agencies.includes(agency) && !!result && !!date && (result === "PASSED" || notes.trim().length > 1)}
      successMessage={`${AGENCY_LABEL[agency] ?? agency} check recorded`}
      onConfirm={() =>
        onSubmit({
          mode: "record",
          agency,
          result,
          checkedOn: date,
          reference: reference.trim() || undefined,
          notes: notes.trim() || undefined,
        })
      }
      onOpenChange={reset}
    >
      <RequiredLegend />
      <div>
        <Label htmlFor="check-agency" required>
          Check
        </Label>
        <select id="check-agency" className="input" aria-required="true" value={agency} onChange={(e) => setAgency(e.target.value)}>
          {agencies.map((a) => (
            <option key={a} value={a}>
              {AGENCY_LABEL[a] ?? a}
            </option>
          ))}
        </select>
      </div>
      <Choice
        label="Result"
        name="check-result"
        required
        value={result}
        onChange={(v) => setResult(v as "PASSED" | "FAILED")}
        options={[
          { value: "PASSED", label: "Passed", tone: "success" },
          { value: "FAILED", label: "Failed", tone: "danger" },
        ]}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="check-date" required>
            Date of check
          </Label>
          <Input id="check-date" type="date" aria-required="true" max={today()} value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div>
          <Label htmlFor="check-ref" optional>
            Certificate number
          </Label>
          <Input id="check-ref" value={reference} onChange={(e) => setReference(e.target.value)} />
        </div>
      </div>
      <div>
        <Label htmlFor="check-note" optional={result !== "FAILED"} required={result === "FAILED"}>
          Note
        </Label>
        <Textarea
          id="check-note"
          rows={2}
          aria-required={result === "FAILED"}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          aria-describedby={noteMissing ? "check-note-error" : undefined}
          aria-invalid={noteMissing || undefined}
        />
        {noteMissing && (
          <p id="check-note-error" className="mt-1.5 text-base text-danger-700">
            Add a note saying why the check failed. It is needed to save a failed result.
          </p>
        )}
      </div>
    </ConfirmAction>
  );
}

function ScheduleAssessment({
  inspectors,
  onSubmit,
  again,
}: {
  inspectors: { id: string; name: string }[];
  onSubmit: (body: object) => Promise<Post>;
  again?: boolean;
}) {
  const [when, setWhen] = React.useState(nextWeekAt10());
  const [inspectorId, setInspectorId] = React.useState(inspectors[0]?.id ?? "");
  return (
    <ConfirmAction
      testId="act-schedule"
      label={again ? "Schedule re-assessment" : "Schedule assessment"}
      icon={<CalendarPlus aria-hidden="true" />}
      title={again ? "Schedule re-assessment" : "Schedule assessment"}
      confirmLabel="Schedule"
      canConfirm={!!when && !!inspectorId && when >= todayStart()}
      successMessage="Assessment scheduled"
      onConfirm={() => onSubmit({ scheduledFor: new Date(when).toISOString(), inspectorId })}
      onOpenChange={(o) => {
        if (o) {
          setWhen(nextWeekAt10());
          setInspectorId(inspectors[0]?.id ?? "");
        }
      }}
    >
      <RequiredLegend />
      <div>
        <Label htmlFor="sched-when" required>
          Date and time
        </Label>
        <Input id="sched-when" type="datetime-local" aria-required="true" min={todayStart()} value={when} onChange={(e) => setWhen(e.target.value)} />
      </div>
      <div>
        <Label htmlFor="sched-inspector" required>
          Inspector
        </Label>
        {inspectors.length ? (
          <select id="sched-inspector" className="input" aria-required="true" value={inspectorId} onChange={(e) => setInspectorId(e.target.value)}>
            {inspectors.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </select>
        ) : (
          <p className="text-base text-danger-700">No inspector covers this region.</p>
        )}
      </div>
    </ConfirmAction>
  );
}
