"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";

type AgeGroup = "INFANT" | "TODDLER" | "PRESCHOOL" | "SCHOOL_AGE";

function ageGroupFromDob(dob: string): AgeGroup {
  if (!dob) return "TODDLER";
  const months =
    (new Date().getTime() - new Date(dob).getTime()) / (1000 * 60 * 60 * 24 * 30.44);
  if (months < 18) return "INFANT";
  if (months < 36) return "TODDLER";
  if (months < 60) return "PRESCHOOL";
  return "SCHOOL_AGE";
}

export function AddChildButton({ caseId }: { caseId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [dob, setDob] = useState("");
  const [hasDisability, setHasDisability] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | undefined>();

  function reset() {
    setFirstName("");
    setLastName("");
    setDob("");
    setHasDisability(false);
    setErr(undefined);
  }

  async function submit() {
    if (!firstName.trim() || !lastName.trim() || !dob) {
      setErr("First name, last name, and date of birth are required.");
      return;
    }
    setBusy(true);
    setErr(undefined);
    const res = await fetch(`/api/caps/applications/${caseId}/children`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        dateOfBirth: dob,
        ageGroup: ageGroupFromDob(dob),
        hasDisability,
      }),
    });
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setErr(j.error || "Could not add child");
      setBusy(false);
      return;
    }
    setBusy(false);
    setOpen(false);
    reset();
    router.refresh();
  }

  return (
    <>
      <button type="button" className="btn-accent" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" /> Add child
      </button>

      {open && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 flex items-center justify-center p-4"
          onClick={() => !busy && setOpen(false)}
        >
          <div
            className="bg-white rounded-lg shadow-xl w-full max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold">Add a child to this case</h3>
              <button
                type="button"
                onClick={() => !busy && setOpen(false)}
                className="text-slate-400 hover:text-slate-700"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              {err && (
                <div className="rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
                  {err}
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">First name</label>
                  <input
                    className="input"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    autoFocus
                  />
                </div>
                <div>
                  <label className="label">Last name</label>
                  <input
                    className="input"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="label">Date of birth</label>
                <input
                  type="date"
                  className="input"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                />
                {dob && (
                  <div className="text-xs text-slate-500 mt-1">
                    Auto-detected age group:{" "}
                    <span className="font-semibold">
                      {ageGroupFromDob(dob).replace("_", " ").toLowerCase()}
                    </span>
                  </div>
                )}
              </div>
              <label className="inline-flex items-center gap-2 text-sm pt-1">
                <input
                  type="checkbox"
                  checked={hasDisability}
                  onChange={(e) => setHasDisability(e.target.checked)}
                />
                <span>Has a documented disability (eligible for enhanced subsidy)</span>
              </label>
              <p className="text-xs text-slate-500 leading-snug">
                A case manager will re-verify your family&apos;s eligibility after a new child is
                added. Your case will move to <strong>Docs requested</strong> until that&apos;s
                complete.
              </p>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 rounded-b-lg flex justify-end gap-2">
              <button
                type="button"
                className="btn-outline"
                onClick={() => setOpen(false)}
                disabled={busy}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={submit}
                disabled={busy || !firstName || !lastName || !dob}
              >
                {busy ? "Adding…" : "Add child"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
