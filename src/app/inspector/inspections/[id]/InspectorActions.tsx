"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, AlertTriangle, XCircle } from "lucide-react";

type Outcome = "PASSED" | "PASSED_WITH_DEFICIENCIES" | "FAILED";

export function InspectorActions({
  inspectionId,
  hasFindings,
}: {
  inspectionId: string;
  hasFindings: boolean;
}) {
  const router = useRouter();
  const [outcome, setOutcome] = useState<Outcome>(hasFindings ? "PASSED_WITH_DEFICIENCIES" : "PASSED");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | undefined>();

  async function submit() {
    setBusy(true);
    setErr(undefined);
    const res = await fetch(`/api/inspections/${inspectionId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ outcome, note: note.trim() || undefined }),
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setErr(j.error || "Could not submit");
      setBusy(false);
      return;
    }
    router.push("/inspector");
    router.refresh();
  }

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="font-bold text-navy-900">Record outcome</h2>
        <p className="text-xs text-slate-500">
          This closes the inspection and advances the application status.
        </p>
      </div>
      <div className="card-body space-y-3">
        {err && (
          <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
            {err}
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          <OutcomeTile
            selected={outcome === "PASSED"}
            onClick={() => setOutcome("PASSED")}
            icon={<CheckCircle2 className="h-5 w-5 text-emerald-600" />}
            title="Passed"
            subtitle="No deficiencies. License-ready."
            tone="success"
          />
          <OutcomeTile
            selected={outcome === "PASSED_WITH_DEFICIENCIES"}
            onClick={() => setOutcome("PASSED_WITH_DEFICIENCIES")}
            icon={<AlertTriangle className="h-5 w-5 text-amber-600" />}
            title="Plan of correction"
            subtitle="Findings present, correctable. POC required."
            tone="warn"
          />
          <OutcomeTile
            selected={outcome === "FAILED"}
            onClick={() => setOutcome("FAILED")}
            icon={<XCircle className="h-5 w-5 text-red-600" />}
            title="Failed"
            subtitle="Critical violations. Cannot proceed."
            tone="danger"
          />
        </div>
        <div>
          <label className="label">Notes</label>
          <textarea
            className="input min-h-[100px]"
            placeholder="Observations, applicant attestations, follow-up window…"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      </div>
      <div className="card-footer flex justify-end gap-2">
        <button
          type="button"
          onClick={submit}
          disabled={busy}
          className={
            outcome === "PASSED"
              ? "btn-primary"
              : outcome === "FAILED"
              ? "btn-danger"
              : "btn-accent"
          }
        >
          {busy
            ? "Submitting…"
            : outcome === "PASSED"
            ? "Submit · License-ready"
            : outcome === "PASSED_WITH_DEFICIENCIES"
            ? "Submit · Open Plan of Correction"
            : "Submit · Mark Failed"}
        </button>
      </div>
    </div>
  );
}

function OutcomeTile({
  selected,
  onClick,
  icon,
  title,
  subtitle,
  tone,
}: {
  selected: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  tone: "success" | "warn" | "danger";
}) {
  const selectedRing =
    tone === "success"
      ? "ring-emerald-500 bg-emerald-50"
      : tone === "warn"
      ? "ring-amber-500 bg-amber-50"
      : "ring-red-500 bg-red-50";
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`text-left rounded-lg border p-3 transition ${
        selected
          ? `ring-2 border-transparent ${selectedRing}`
          : "border-slate-200 bg-white hover:border-slate-300"
      }`}
    >
      <div className="flex items-center gap-2">
        {icon}
        <div className="font-bold text-sm text-navy-900">{title}</div>
      </div>
      <div className="text-xs text-slate-600 mt-1 leading-snug">{subtitle}</div>
    </button>
  );
}
