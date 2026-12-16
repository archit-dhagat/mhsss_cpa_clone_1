"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, AlertCircle } from "lucide-react";
import { GenericBadge } from "@/components/StatusBadge";

interface Finding {
  id: string;
  indicatorCode: string;
  description: string;
  severity: string;
  correctable: boolean;
}

export function FindingsForm({
  inspectionId,
  existing,
}: {
  inspectionId: string;
  existing: Finding[];
}) {
  const router = useRouter();
  const [findings, setFindings] = useState<Finding[]>(existing);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | undefined>();

  // Draft fields for new finding
  const [code, setCode] = useState("");
  const [desc, setDesc] = useState("");
  const [sev, setSev] = useState<"A" | "B" | "C" | "D">("B");
  const [correctable, setCorrectable] = useState(true);

  async function addFinding() {
    if (!code.trim() || !desc.trim()) {
      setErr("Rule code and description are required.");
      return;
    }
    setBusy(true);
    setErr(undefined);
    const res = await fetch(`/api/inspections/${inspectionId}/findings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        indicatorCode: code.trim(),
        description: desc.trim(),
        severity: sev,
        correctable,
      }),
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setErr(j.error || "Could not save finding");
      setBusy(false);
      return;
    }
    const j = await res.json();
    setFindings((arr) => [...arr, j.finding]);
    setCode("");
    setDesc("");
    setSev("B");
    setCorrectable(true);
    setBusy(false);
    router.refresh();
  }

  async function removeFinding(id: string) {
    setBusy(true);
    const res = await fetch(`/api/inspections/${inspectionId}/findings/${id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setFindings((arr) => arr.filter((f) => f.id !== id));
    }
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="card">
      <div className="card-header flex items-center justify-between">
        <div>
          <h2 className="font-bold text-navy-900">Findings</h2>
          <p className="text-xs text-slate-500">
            Add each cited rule. Severity is the class (A = most serious).
          </p>
        </div>
        <GenericBadge tone={findings.length > 0 ? "warn" : "neutral"}>
          {findings.length} on file
        </GenericBadge>
      </div>

      {findings.length > 0 && (
        <ul className="divide-y divide-slate-100">
          {findings.map((f) => (
            <li key={f.id} className="px-6 py-3 flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-slate-500">{f.indicatorCode}</span>
                  <GenericBadge
                    tone={f.severity === "A" ? "danger" : f.severity === "B" ? "warn" : "info"}
                  >
                    Class {f.severity}
                  </GenericBadge>
                  {!f.correctable && (
                    <GenericBadge tone="danger">Non-correctable</GenericBadge>
                  )}
                </div>
                <div className="text-sm text-slate-700 mt-1">{f.description}</div>
              </div>
              <button
                type="button"
                onClick={() => removeFinding(f.id)}
                disabled={busy}
                className="text-slate-400 hover:text-red-600 transition"
                title="Remove finding"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="card-footer space-y-3">
        {err && (
          <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700 flex items-start gap-2">
            <AlertCircle className="h-4 w-4 mt-0.5" />
            <span>{err}</span>
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
          <div className="md:col-span-1">
            <label className="label text-xs">Rule code</label>
            <input
              className="input text-sm"
              placeholder=".21(1)(p)"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <label className="label text-xs">Description</label>
            <input
              className="input text-sm"
              placeholder="e.g. Pediatric CPR certification expired"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
            />
          </div>
          <div>
            <label className="label text-xs">Severity</label>
            <select
              className="input text-sm"
              value={sev}
              onChange={(e) => setSev(e.target.value as "A" | "B" | "C" | "D")}
            >
              <option value="A">A — critical</option>
              <option value="B">B — serious</option>
              <option value="C">C — moderate</option>
              <option value="D">D — minor</option>
            </select>
          </div>
          <div className="flex flex-col">
            <label className="label text-xs">Correctable?</label>
            <label className="inline-flex items-center gap-2 text-sm pt-2">
              <input
                type="checkbox"
                checked={correctable}
                onChange={(e) => setCorrectable(e.target.checked)}
              />
              <span>Yes</span>
            </label>
          </div>
        </div>
        <button type="button" onClick={addFinding} disabled={busy} className="btn-outline">
          <Plus className="h-4 w-4" /> {busy ? "Saving…" : "Add finding"}
        </button>
      </div>
    </div>
  );
}
