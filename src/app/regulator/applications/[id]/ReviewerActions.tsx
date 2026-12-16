"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ClipboardCheck,
  CalendarPlus,
  ScrollText,
  MessageSquarePlus,
} from "lucide-react";
import { fmtDateTime } from "@/lib/format";
import { ALLOWED_TRANSITIONS, APP_STATUS_LABEL, type AppStatus } from "@/lib/statuses";
import type { LicenseType } from "@/lib/documents";

interface InspectionLite {
  id: string;
  scheduledFor: string;
  completedAt: string | null;
  outcome: string | null;
  inspectorName: string | null;
}

export function ReviewerActions({
  applicationId,
  currentStatus,
  licenseType,
  proposedCapacity,
  existingInspections,
}: {
  applicationId: string;
  currentStatus: string;
  licenseType: LicenseType;
  proposedCapacity: number;
  facilityId: string | null;
  applicantId: string;
  existingInspections: InspectionLite[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [showRequestDocs, setShowRequestDocs] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);
  const [scheduledFor, setScheduledFor] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    d.setHours(10, 0, 0, 0);
    return d.toISOString().slice(0, 16);
  });
  const [showCompleteInspection, setShowCompleteInspection] = useState(false);
  const [outcome, setOutcome] = useState<"PASSED" | "PASSED_WITH_DEFICIENCIES" | "FAILED">("PASSED");
  const [findingNote, setFindingNote] = useState("");

  const allowed = ALLOWED_TRANSITIONS[currentStatus as AppStatus] ?? [];
  const openInspection = existingInspections.find((i) => !i.completedAt);

  async function transition(toStatus: AppStatus, extraNote?: string) {
    setBusy(true);
    await fetch(`/api/applications/${applicationId}/transition`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toStatus, note: extraNote ?? note }),
    });
    setNote("");
    setShowRequestDocs(false);
    setBusy(false);
    router.refresh();
  }

  async function startReview() {
    setBusy(true);
    await fetch(`/api/applications/${applicationId}/transition`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toStatus: "UNDER_REVIEW", claimAsReviewer: true, note: "Started review" }),
    });
    setBusy(false);
    router.refresh();
  }

  async function scheduleInspection() {
    setBusy(true);
    await fetch(`/api/applications/${applicationId}/inspect`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scheduledFor }),
    });
    setShowSchedule(false);
    setBusy(false);
    router.refresh();
  }

  async function completeInspection() {
    if (!openInspection) return;
    setBusy(true);
    await fetch(`/api/inspections/${openInspection.id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ outcome, note: findingNote }),
    });
    setShowCompleteInspection(false);
    setBusy(false);
    router.refresh();
  }

  async function issueLicense() {
    setBusy(true);
    await fetch(`/api/applications/${applicationId}/issue`, { method: "POST" });
    setBusy(false);
    router.refresh();
  }

  // Render the contextual action set
  return (
    <div className="card border-l-4 border-l-accent-500">
      <div className="card-body">
        <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-3">
          Reviewer actions
        </div>

        {currentStatus === "SUBMITTED" && (
          <Action
            title="Application submitted"
            body="Claim this application and start the initial review."
          >
            <button onClick={startReview} disabled={busy} className="btn-primary">
              <ClipboardCheck className="h-4 w-4" /> Start review
            </button>
          </Action>
        )}

        {currentStatus === "UNDER_REVIEW" && (
          <div className="space-y-3">
            <div className="text-sm text-slate-700 mb-2">
              Review the documents at right. Then choose an action:
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                disabled={busy}
                onClick={() => transition("EXTERNAL_CHECKS", note || "Approved — proceed to inspection")}
                className="btn-primary"
              >
                <CheckCircle2 className="h-4 w-4" /> Approve & proceed to inspection
              </button>
              <button
                disabled={busy}
                onClick={() => setShowRequestDocs(true)}
                className="btn-outline"
              >
                <AlertTriangle className="h-4 w-4" /> Request more documents
              </button>
              <button
                disabled={busy}
                onClick={() => transition("REFUSED", note || "Application denied")}
                className="btn-danger"
              >
                <XCircle className="h-4 w-4" /> Deny
              </button>
            </div>
            {showRequestDocs && (
              <div className="mt-3 rounded-md border border-amber-200 bg-amber-50 p-4 space-y-2">
                <label className="label">Note to applicant *</label>
                <textarea
                  className="input"
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Describe what's missing or needs revision..."
                />
                <div className="flex gap-2 justify-end">
                  <button onClick={() => setShowRequestDocs(false)} className="btn-ghost">
                    Cancel
                  </button>
                  <button
                    onClick={() => transition("DOCS_REQUESTED")}
                    disabled={busy || !note.trim()}
                    className="btn-accent"
                  >
                    <MessageSquarePlus className="h-4 w-4" /> Send request
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {currentStatus === "DOCS_REQUESTED" && (
          <Action
            title="Waiting on applicant"
            body="The applicant has been asked to provide additional or revised documents."
          />
        )}

        {currentStatus === "REGISTERED" && (
          <div className="space-y-3">
            <Action
              title="Approved — schedule inspection"
              body="Schedule the pre-licensure on-site inspection."
            >
              <button onClick={() => setShowSchedule(true)} disabled={busy} className="btn-primary">
                <CalendarPlus className="h-4 w-4" /> Schedule inspection
              </button>
            </Action>
            {showSchedule && (
              <div className="rounded-md border border-slate-200 bg-slate-50 p-4 space-y-2">
                <label className="label">Scheduled date & time</label>
                <input
                  type="datetime-local"
                  className="input max-w-xs"
                  value={scheduledFor}
                  onChange={(e) => setScheduledFor(e.target.value)}
                />
                <div className="flex gap-2 justify-end">
                  <button onClick={() => setShowSchedule(false)} className="btn-ghost">
                    Cancel
                  </button>
                  <button onClick={scheduleInspection} disabled={busy} className="btn-accent">
                    Schedule
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {currentStatus === "ASSESSMENT_SCHEDULED" && openInspection && (
          <div className="space-y-3">
            <Action
              title={`Inspection scheduled for ${fmtDateTime(openInspection.scheduledFor)}`}
              body="Once the inspection is conducted, record the outcome."
            >
              <button
                onClick={() => setShowCompleteInspection(true)}
                disabled={busy}
                className="btn-primary"
              >
                <ClipboardCheck className="h-4 w-4" /> Record inspection outcome
              </button>
            </Action>
            {showCompleteInspection && (
              <div className="rounded-md border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div>
                  <label className="label">Outcome *</label>
                  <select
                    className="input max-w-xs"
                    value={outcome}
                    onChange={(e) => setOutcome(e.target.value as any)}
                  >
                    <option value="PASSED">Passed (no deficiencies)</option>
                    <option value="PASSED_WITH_DEFICIENCIES">
                      Passed with deficiencies (Plan of Correction)
                    </option>
                    <option value="FAILED">Failed</option>
                  </select>
                </div>
                <div>
                  <label className="label">Notes</label>
                  <textarea
                    className="input"
                    rows={3}
                    value={findingNote}
                    onChange={(e) => setFindingNote(e.target.value)}
                    placeholder="Findings or notes..."
                  />
                </div>
                <div className="flex gap-2 justify-end">
                  <button onClick={() => setShowCompleteInspection(false)} className="btn-ghost">
                    Cancel
                  </button>
                  <button onClick={completeInspection} disabled={busy} className="btn-accent">
                    Record outcome
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {currentStatus === "ASSESSMENT_COMPLETE" && (
          <Action
            title="Decision pending"
            body="The inspection is complete and ready for license issuance or denial."
          >
            <div className="flex gap-2">
              <button onClick={issueLicense} disabled={busy} className="btn-primary">
                <ScrollText className="h-4 w-4" /> Issue license
              </button>
              <button
                onClick={() => transition("REFUSED", note || "Denied after inspection")}
                disabled={busy}
                className="btn-danger"
              >
                <XCircle className="h-4 w-4" /> Deny
              </button>
            </div>
          </Action>
        )}

        {currentStatus === "COMPLIANCE_NOTICE" && (
          <Action
            title="Plan of correction in progress"
            body="The applicant has 30 days to address deficiencies. Re-inspect when ready."
          >
            <button
              onClick={() => transition("ASSESSMENT_COMPLETE", "Re-inspected — corrections verified")}
              disabled={busy}
              className="btn-primary"
            >
              Mark corrections verified
            </button>
          </Action>
        )}

        {currentStatus === "LICENSED" && (
          <Action
            title="License issued"
            body="This application has been completed. The license is active."
          />
        )}

        {(currentStatus === "REFUSED" || currentStatus === "WITHDRAWN") && (
          <Action
            title={`Application ${currentStatus.toLowerCase()}`}
            body="No further action available."
          />
        )}
      </div>
    </div>
  );
}

function Action({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children?: React.ReactNode;
}) {
  return (
    <div>
      <div className="font-bold text-navy-900">{title}</div>
      <div className="text-sm text-slate-600 mt-0.5 mb-3">{body}</div>
      {children}
    </div>
  );
}
