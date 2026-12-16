"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, XCircle, FileSearch } from "lucide-react";

export function CapsCaseActions({ caseId, status }: { caseId: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  async function approve() {
    setBusy(true);
    await fetch(`/api/caps/applications/${caseId}/decide`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision: "APPROVED", reviewerNotes: note || "Eligibility verified" }),
    });
    setBusy(false);
    router.refresh();
  }
  async function deny() {
    setBusy(true);
    await fetch(`/api/caps/applications/${caseId}/decide`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision: "DENIED", reviewerNotes: note || "Not eligible" }),
    });
    setBusy(false);
    router.refresh();
  }
  async function startReview() {
    setBusy(true);
    await fetch(`/api/caps/applications/${caseId}/decide`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ decision: "UNDER_REVIEW" }),
    });
    setBusy(false);
    router.refresh();
  }

  if (status === "APPROVED" || status === "DENIED" || status === "CLOSED") return null;

  return (
    <div className="card border-l-4 border-l-accent-500">
      <div className="card-body">
        <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold mb-3">
          Reviewer actions
        </div>

        {status === "SUBMITTED" && (
          <div className="space-y-3">
            <div className="text-sm text-slate-700">Claim this case and start eligibility review.</div>
            <button onClick={startReview} disabled={busy} className="btn-primary">
              <FileSearch className="h-4 w-4" /> Start review
            </button>
          </div>
        )}

        {status === "UNDER_REVIEW" && (
          <div className="space-y-3">
            <div className="text-sm text-slate-700">Verify eligibility (income, activity, citizenship, priority group). Then make a decision.</div>
            <textarea
              className="input"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Reviewer notes (optional)…"
            />
            <div className="flex gap-2">
              <button onClick={approve} disabled={busy} className="btn-primary">
                <CheckCircle2 className="h-4 w-4" /> Approve & issue scholarships
              </button>
              <button onClick={deny} disabled={busy} className="btn-danger">
                <XCircle className="h-4 w-4" /> Deny
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
