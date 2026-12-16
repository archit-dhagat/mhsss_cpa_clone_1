"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, ChevronLeft, Check, Plus, Trash2 } from "lucide-react";

const STEPS = ["Household", "Income", "Activity", "Children", "Citizenship", "Review"] as const;

interface Child {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  ageGroup: string;
}

const SMI_CAP_BY_HH: Record<number, number> = { 1: 2700, 2: 3500, 3: 4500, 4: 5500, 5: 6500, 6: 7500 };

function smiPercent(monthlyIncome: number, hh: number): number {
  const cap = hh >= 6 ? 7500 + (hh - 6) * 1000 : SMI_CAP_BY_HH[hh] ?? 2700;
  return Math.round((monthlyIncome / cap) * 100);
}

function familyFee(monthlyIncome: number, hh: number): number {
  const smi = smiPercent(monthlyIncome, hh);
  if (smi >= 85) return 0;
  if (smi >= 70) return 240;
  if (smi >= 50) return 160;
  if (smi >= 30) return 80;
  return 0;
}

export function CapsApplyWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | undefined>();

  const [data, setData] = useState({
    householdSize: 3,
    monthlyIncome: 3200,
    activityType: "EMPLOYMENT",
    activityHoursPerWeek: 36,
    priorityGroup: "" as string,
    county: "DeKalb",
    citizenshipVerified: true,
    immunizationVerified: true,
    children: [
      { firstName: "", lastName: "", dateOfBirth: "", ageGroup: "TODDLER" } as Child,
    ],
  });

  const smi = useMemo(() => smiPercent(data.monthlyIncome, data.householdSize), [data.monthlyIncome, data.householdSize]);
  const fee = useMemo(() => familyFee(data.monthlyIncome, data.householdSize), [data.monthlyIncome, data.householdSize]);
  const eligibleByIncome = smi < 85;
  const eligibleByActivity = data.activityHoursPerWeek >= 24 || !!data.priorityGroup;

  function set<K extends keyof typeof data>(k: K, v: (typeof data)[K]) {
    setData((d) => ({ ...d, [k]: v }));
  }

  function setChild(i: number, k: keyof Child, v: string) {
    setData((d) => {
      const arr = [...d.children];
      arr[i] = { ...arr[i], [k]: v };
      return { ...d, children: arr };
    });
  }

  function addChild() {
    setData((d) => ({
      ...d,
      children: [...d.children, { firstName: "", lastName: "", dateOfBirth: "", ageGroup: "TODDLER" }],
    }));
  }
  function removeChild(i: number) {
    setData((d) => ({ ...d, children: d.children.filter((_, idx) => idx !== i) }));
  }

  async function submit() {
    setBusy(true);
    setErr(undefined);
    const res = await fetch("/api/caps/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) {
      setErr(json.error || "Could not submit application");
      setBusy(false);
      return;
    }
    router.push(`/parent/caps/${json.id}`);
    router.refresh();
  }

  return (
    <div className="grid grid-cols-12 gap-6">
      <aside className="col-span-3">
        <div className="card card-body">
          <ol className="space-y-1">
            {STEPS.map((label, i) => {
              const active = i === step;
              const done = i < step;
              return (
                <li
                  key={label}
                  className={[
                    "flex items-center gap-3 px-3 py-2 rounded-md text-sm",
                    active ? "bg-navy-50 text-navy-900 font-semibold" : "",
                    done ? "text-emerald-700" : "text-slate-600",
                  ].join(" ")}
                >
                  <span
                    className={[
                      "h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold",
                      done ? "bg-emerald-600 text-white" : active ? "bg-navy-900 text-white" : "bg-slate-200 text-slate-500",
                    ].join(" ")}
                  >
                    {done ? <Check className="h-3 w-3" /> : i + 1}
                  </span>
                  {label}
                </li>
              );
            })}
          </ol>
          <div className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs">
            <Indicator label="State Median Income %" value={`${smi}%`} ok={smi < 85} />
            <Indicator label="Activity ≥ 24 hr/wk" value={data.activityHoursPerWeek + " hr/wk"} ok={eligibleByActivity} />
            <Indicator label="Estimated family fee" value={"$" + fee + "/mo"} ok={true} />
          </div>
        </div>
      </aside>

      <section className="col-span-9">
        <div className="card">
          <div className="card-body min-h-[400px]">
            {step === 0 && (
              <div>
                <h3 className="text-xl font-bold mb-1">Household</h3>
                <p className="text-sm text-slate-600 mb-6">Tell us about your family unit.</p>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Household size *</label>
                    <input
                      type="number"
                      min={1}
                      className="input"
                      value={data.householdSize}
                      onChange={(e) => set("householdSize", Number(e.target.value))}
                    />
                  </div>
                  <div>
                    <label className="label">County of residence *</label>
                    <input
                      className="input"
                      value={data.county}
                      onChange={(e) => set("county", e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 1 && (
              <div>
                <h3 className="text-xl font-bold mb-1">Income</h3>
                <p className="text-sm text-slate-600 mb-6">Combined gross monthly income for everyone in your household.</p>
                <div>
                  <label className="label">Monthly household income *</label>
                  <input
                    type="number"
                    min={0}
                    className="input max-w-xs"
                    value={data.monthlyIncome}
                    onChange={(e) => set("monthlyIncome", Number(e.target.value))}
                  />
                </div>
                <div className="mt-4 p-3 rounded-md bg-slate-50 border border-slate-200 text-sm">
                  <div>
                    State Median Income (SMI) for your household size: <strong>${SMI_CAP_BY_HH[data.householdSize] ?? 7500 + (data.householdSize - 6) * 1000}</strong> / mo
                  </div>
                  <div className="mt-1">
                    Your income is <strong>{smi}% of SMI</strong>. Eligibility cap is <strong>85%</strong>.
                  </div>
                  {smi >= 85 && (
                    <div className="mt-2 text-amber-700 font-semibold">
                      Income exceeds 85% SMI — you may not be eligible unless a priority group applies.
                    </div>
                  )}
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <h3 className="text-xl font-bold mb-1">Activity</h3>
                <p className="text-sm text-slate-600 mb-6">
                  Subsidy requires a state-approved activity at 24+ hours per week (employment,
                  school, training, or job search). Some priority groups are exempt.
                </p>
                <div className="space-y-4">
                  <div>
                    <label className="label">Activity *</label>
                    <select
                      className="input max-w-md"
                      value={data.activityType}
                      onChange={(e) => set("activityType", e.target.value)}
                    >
                      <option value="EMPLOYMENT">Employment</option>
                      <option value="EDUCATION">School / postsecondary</option>
                      <option value="TRAINING">Training / vocational</option>
                      <option value="JOB_SEARCH">Job search (≤13 wk)</option>
                      <option value="NONE">None</option>
                    </select>
                  </div>
                  <div>
                    <label className="label">Hours per week *</label>
                    <input
                      type="number"
                      min={0}
                      className="input max-w-xs"
                      value={data.activityHoursPerWeek}
                      onChange={(e) => set("activityHoursPerWeek", Number(e.target.value))}
                    />
                  </div>
                  <div>
                    <label className="label">Priority group (optional)</label>
                    <select
                      className="input max-w-md"
                      value={data.priorityGroup}
                      onChange={(e) => set("priorityGroup", e.target.value)}
                    >
                      <option value="">None / not applicable</option>
                      <option value="VLI">Very low income (&lt;150% FPL)</option>
                      <option value="DV">Domestic violence</option>
                      <option value="DISABILITY">Children with disabilities</option>
                      <option value="HOMELESS">Lacks fixed/regular housing</option>
                      <option value="TANF">TANF participant</option>
                      <option value="DFCS_CUSTODY">DFCS custody</option>
                      <option value="GRG">Grandparents Raising Grandchildren</option>
                      <option value="MINOR_PARENT">Minor parent</option>
                      <option value="STUDENT_PARENT">Student parent (postsecondary)</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div>
                <h3 className="text-xl font-bold mb-1">Children</h3>
                <p className="text-sm text-slate-600 mb-6">Children needing care (must be 12 or younger; up to 17 with disability).</p>
                <ul className="space-y-3">
                  {data.children.map((c, i) => (
                    <li key={i} className="grid grid-cols-12 gap-2 items-end">
                      <div className="col-span-3">
                        <label className="label">First name</label>
                        <input className="input" value={c.firstName} onChange={(e) => setChild(i, "firstName", e.target.value)} />
                      </div>
                      <div className="col-span-3">
                        <label className="label">Last name</label>
                        <input className="input" value={c.lastName} onChange={(e) => setChild(i, "lastName", e.target.value)} />
                      </div>
                      <div className="col-span-3">
                        <label className="label">Date of birth</label>
                        <input type="date" className="input" value={c.dateOfBirth} onChange={(e) => setChild(i, "dateOfBirth", e.target.value)} />
                      </div>
                      <div className="col-span-2">
                        <label className="label">Age group</label>
                        <select className="input" value={c.ageGroup} onChange={(e) => setChild(i, "ageGroup", e.target.value)}>
                          <option value="INFANT">Infant</option>
                          <option value="TODDLER">Toddler</option>
                          <option value="PRESCHOOL">Preschool</option>
                          <option value="SCHOOL_AGE">School-age</option>
                        </select>
                      </div>
                      <div className="col-span-1">
                        {data.children.length > 1 && (
                          <button onClick={() => removeChild(i)} className="btn-outline" title="Remove">
                            <Trash2 className="h-4 w-4 text-red-600" />
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
                <button onClick={addChild} className="btn-outline mt-4">
                  <Plus className="h-4 w-4" /> Add another child
                </button>
              </div>
            )}

            {step === 4 && (
              <div>
                <h3 className="text-xl font-bold mb-1">Citizenship & immunization</h3>
                <p className="text-sm text-slate-600 mb-6">
                  Each child must be a U.S. citizen or qualified alien (verified via SAVE) and have a current
                  immunization certificate. You have 45 days after submission to provide documentation.
                </p>
                <div className="space-y-3">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={data.citizenshipVerified}
                      onChange={(e) => set("citizenshipVerified", e.target.checked)}
                    />
                    <span>I have proof of citizenship / qualified alien status for each child.</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={data.immunizationVerified}
                      onChange={(e) => set("immunizationVerified", e.target.checked)}
                    />
                    <span>I have current immunization certificates (Form 3231) for each child.</span>
                  </label>
                </div>
              </div>
            )}

            {step === 5 && (
              <div>
                <h3 className="text-xl font-bold mb-1">Review & submit</h3>
                <p className="text-sm text-slate-600 mb-6">
                  We&apos;ll create your subsidy case with the information below. A case manager will
                  follow up within 30 calendar days.
                </p>
                <dl className="grid grid-cols-2 gap-4 text-sm">
                  <Pair label="Household size" v={String(data.householdSize)} />
                  <Pair label="County" v={data.county} />
                  <Pair label="Monthly income" v={`$${data.monthlyIncome.toLocaleString()}`} />
                  <Pair label="SMI %" v={`${smi}%`} />
                  <Pair label="Activity" v={`${data.activityType} · ${data.activityHoursPerWeek} hr/wk`} />
                  <Pair label="Priority group" v={data.priorityGroup || "—"} />
                  <Pair label="Children" v={String(data.children.length)} />
                  <Pair label="Estimated family fee" v={`$${fee} / mo`} />
                </dl>
                <div className="mt-4 p-3 rounded-md bg-emerald-50 border border-emerald-200 text-sm">
                  <strong>Eligibility preview:</strong>{" "}
                  {eligibleByIncome && eligibleByActivity ? (
                    <span className="text-emerald-700">Likely eligible — pending document verification.</span>
                  ) : (
                    <span className="text-amber-700">Not likely eligible based on income/activity.</span>
                  )}
                </div>
              </div>
            )}

            {err && (
              <div className="mt-4 rounded-md bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
                {err}
              </div>
            )}
          </div>

          <div className="card-footer flex justify-between">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="btn-outline"
            >
              <ChevronLeft className="h-4 w-4" /> Back
            </button>
            {step < STEPS.length - 1 ? (
              <button onClick={() => setStep((s) => s + 1)} className="btn-primary">
                Continue <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button onClick={submit} disabled={busy} className="btn-accent">
                {busy ? "Submitting…" : "Submit application"}
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function Pair({ label, v }: { label: string; v?: string }) {
  return (
    <div className="border-b border-slate-100 pb-2">
      <dt className="text-xs uppercase tracking-wider text-slate-500 font-semibold">{label}</dt>
      <dd className="mt-0.5 text-slate-800">{v || "—"}</dd>
    </div>
  );
}

function Indicator({ label, value, ok }: { label: string; value: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <div className="text-slate-600">{label}</div>
      <div className={`font-semibold ${ok ? "text-emerald-700" : "text-amber-700"}`}>{value}</div>
    </div>
  );
}
