"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Home, ChevronRight, ChevronLeft, Check } from "lucide-react";

type LicenseType = "CCLC" | "FCCLH" | "";

const STEPS = ["Type", "Facility", "Operations", "Contact", "Review"] as const;

export function ApplyWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | undefined>();

  const [data, setData] = useState({
    licenseType: "" as LicenseType,
    centerName: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "GA",
    zip: "",
    county: "",
    ownershipType: "INDIVIDUAL",
    proposedCapacity: 6,
    proposedAges: "Infant, Toddler, Preschool",
    hoursOfOperation: "6:30 AM – 6:00 PM",
    daysOfOperation: "Monday – Friday",
    contactPhone: "",
    contactEmail: "",
  });

  function set<K extends keyof typeof data>(k: K, v: (typeof data)[K]) {
    setData((d) => ({ ...d, [k]: v }));
  }

  function next() {
    setErr(undefined);
    if (step === 0 && !data.licenseType) {
      setErr("Please select a license type.");
      return;
    }
    if (step === 1) {
      if (!data.centerName.trim() || !data.addressLine1 || !data.city || !data.zip || !data.county) {
        setErr("Please complete all required fields.");
        return;
      }
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  async function submit() {
    setBusy(true);
    setErr(undefined);
    const res = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) {
      setErr(json.error || "Could not create application");
      setBusy(false);
      return;
    }
    router.push(`/applicant/applications/${json.id}`);
    router.refresh();
  }

  return (
    <div className="grid grid-cols-12 gap-6">
      {/* Stepper */}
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
                      done
                        ? "bg-emerald-600 text-white"
                        : active
                        ? "bg-navy-900 text-white"
                        : "bg-slate-200 text-slate-500",
                    ].join(" ")}
                  >
                    {done ? <Check className="h-3 w-3" /> : i + 1}
                  </span>
                  {label}
                </li>
              );
            })}
          </ol>
        </div>
      </aside>

      {/* Content */}
      <section className="col-span-9">
        <div className="card">
          <div className="card-body min-h-[400px]">
            {step === 0 && <Step0 data={data} set={set} />}
            {step === 1 && <Step1 data={data} set={set} />}
            {step === 2 && <Step2 data={data} set={set} />}
            {step === 3 && <Step3 data={data} set={set} />}
            {step === 4 && <Step4 data={data} />}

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
              <button type="button" onClick={next} className="btn-primary">
                Continue <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={submit}
                disabled={busy}
                className="btn-accent"
              >
                {busy ? "Saving…" : "Save draft & continue"}
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function Step0({
  data,
  set,
}: {
  data: any;
  set: <K extends string>(k: K, v: any) => void;
}) {
  return (
    <div>
      <h3 className="text-xl font-bold mb-1">What kind of child care will you provide?</h3>
      <p className="text-sm text-slate-600 mb-6">
        This determines which rules and document checklist apply to your application.
      </p>
      <div className="grid grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => set("licenseType", "FCCLH")}
          className={`text-left rounded-lg border-2 p-5 transition ${
            data.licenseType === "FCCLH"
              ? "border-navy-900 bg-navy-50"
              : "border-slate-200 hover:border-slate-300"
          }`}
        >
          <Home className="h-6 w-6 text-navy-900 mb-3" />
          <div className="text-lg font-bold">Family Child Care Learning Home</div>
          <div className="text-xs text-slate-500 mt-0.5">FCCLH</div>
          <p className="text-sm text-slate-600 mt-3 leading-relaxed">
            Care provided in your home for up to <strong>6 unrelated children</strong> under 13.
            10-hour pre-service training. $50 annual fee.
          </p>
        </button>
        <button
          type="button"
          onClick={() => set("licenseType", "CCLC")}
          className={`text-left rounded-lg border-2 p-5 transition ${
            data.licenseType === "CCLC"
              ? "border-navy-900 bg-navy-50"
              : "border-slate-200 hover:border-slate-300"
          }`}
        >
          <Building2 className="h-6 w-6 text-navy-900 mb-3" />
          <div className="text-lg font-bold">Child Care Learning Center</div>
          <div className="text-xs text-slate-500 mt-0.5">CCLC</div>
          <p className="text-sm text-slate-600 mt-3 leading-relaxed">
            Group care for <strong>7+ children</strong>. 40-hour Director training. Capacity-based fee
            ($50–$250 annual).
          </p>
        </button>
      </div>
    </div>
  );
}

function Step1({ data, set }: { data: any; set: any }) {
  return (
    <div>
      <h3 className="text-xl font-bold mb-1">Facility information</h3>
      <p className="text-sm text-slate-600 mb-6">
        Where will care be provided?
      </p>
      <div className="space-y-4">
        <div>
          <label className="label">Center / Home name *</label>
          <input
            className="input"
            value={data.centerName}
            onChange={(e) => set("centerName", e.target.value)}
            placeholder="e.g. Sunrise Children's Center"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className="label">Street address *</label>
            <input
              className="input"
              value={data.addressLine1}
              onChange={(e) => set("addressLine1", e.target.value)}
              placeholder="123 Main Street"
            />
          </div>
          <div className="col-span-2">
            <label className="label">Address line 2</label>
            <input
              className="input"
              value={data.addressLine2}
              onChange={(e) => set("addressLine2", e.target.value)}
              placeholder="Suite, unit, etc. (optional)"
            />
          </div>
          <div>
            <label className="label">City *</label>
            <input
              className="input"
              value={data.city}
              onChange={(e) => set("city", e.target.value)}
            />
          </div>
          <div>
            <label className="label">State *</label>
            <input
              className="input"
              value={data.state}
              onChange={(e) => set("state", e.target.value)}
            />
          </div>
          <div>
            <label className="label">ZIP *</label>
            <input
              className="input"
              value={data.zip}
              onChange={(e) => set("zip", e.target.value)}
            />
          </div>
          <div>
            <label className="label">County *</label>
            <input
              className="input"
              value={data.county}
              onChange={(e) => set("county", e.target.value)}
              placeholder="e.g. Fulton"
            />
          </div>
        </div>
        <div>
          <label className="label">Ownership type *</label>
          <select
            className="input"
            value={data.ownershipType}
            onChange={(e) => set("ownershipType", e.target.value)}
          >
            <option value="INDIVIDUAL">Individual / Sole Proprietor</option>
            <option value="PARTNERSHIP">Partnership</option>
            <option value="CORPORATION">Corporation</option>
            <option value="LLC">LLC</option>
          </select>
        </div>
      </div>
    </div>
  );
}

function Step2({ data, set }: { data: any; set: any }) {
  return (
    <div>
      <h3 className="text-xl font-bold mb-1">Operations</h3>
      <p className="text-sm text-slate-600 mb-6">
        Capacity, ages served, and hours of operation.
      </p>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Proposed capacity *</label>
            <input
              type="number"
              min={1}
              className="input"
              value={data.proposedCapacity}
              onChange={(e) => set("proposedCapacity", Number(e.target.value))}
            />
            <div className="text-xs text-slate-500 mt-1">
              Maximum number of children present at any one time.
            </div>
          </div>
          <div>
            <label className="label">Ages served *</label>
            <input
              className="input"
              value={data.proposedAges}
              onChange={(e) => set("proposedAges", e.target.value)}
              placeholder="Infant, Toddler, Preschool"
            />
          </div>
        </div>
        <div>
          <label className="label">Days of operation *</label>
          <input
            className="input"
            value={data.daysOfOperation}
            onChange={(e) => set("daysOfOperation", e.target.value)}
            placeholder="Monday – Friday"
          />
        </div>
        <div>
          <label className="label">Hours of operation *</label>
          <input
            className="input"
            value={data.hoursOfOperation}
            onChange={(e) => set("hoursOfOperation", e.target.value)}
            placeholder="6:30 AM – 6:00 PM"
          />
        </div>
      </div>
    </div>
  );
}

function Step3({ data, set }: { data: any; set: any }) {
  return (
    <div>
      <h3 className="text-xl font-bold mb-1">Contact information</h3>
      <p className="text-sm text-slate-600 mb-6">
        How can your licensing consultant reach you?
      </p>
      <div className="space-y-4">
        <div>
          <label className="label">Phone</label>
          <input
            className="input"
            value={data.contactPhone}
            onChange={(e) => set("contactPhone", e.target.value)}
            placeholder="(404) 555-0100"
          />
        </div>
        <div>
          <label className="label">Email</label>
          <input
            type="email"
            className="input"
            value={data.contactEmail}
            onChange={(e) => set("contactEmail", e.target.value)}
            placeholder="director@example.com"
          />
        </div>
      </div>
    </div>
  );
}

function Step4({ data }: { data: any }) {
  return (
    <div>
      <h3 className="text-xl font-bold mb-1">Review & save draft</h3>
      <p className="text-sm text-slate-600 mb-6">
        We'll save this as a draft. You'll then upload your required documents and submit when ready.
      </p>
      <dl className="grid grid-cols-2 gap-4 text-sm">
        <Pair label="License type" v={data.licenseType} />
        <Pair label="Ownership" v={data.ownershipType} />
        <Pair label="Center / Home name" v={data.centerName} />
        <Pair label="Capacity" v={String(data.proposedCapacity)} />
        <Pair
          label="Address"
          v={`${data.addressLine1}${data.addressLine2 ? ", " + data.addressLine2 : ""}, ${data.city}, ${data.state} ${data.zip}`}
        />
        <Pair label="County" v={data.county} />
        <Pair label="Days" v={data.daysOfOperation} />
        <Pair label="Hours" v={data.hoursOfOperation} />
        <Pair label="Phone" v={data.contactPhone} />
        <Pair label="Email" v={data.contactEmail} />
      </dl>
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
