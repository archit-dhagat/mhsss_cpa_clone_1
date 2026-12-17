"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, RequiredLegend } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { CARE_TYPES, REFERRAL_REASONS, REFERRAL_SOURCES } from "@/lib/referrals";

const today = () => new Date().toISOString().slice(0, 10);

export function NewReferralForm({ regions }: { regions: { id: string; number: number; name: string }[] }) {
  const router = useRouter();
  const [f, setF] = useState({
    childFirstName: "",
    childSurname: "",
    childDateOfBirth: "",
    regionId: regions.length === 1 ? regions[0].id : "",
    careType: "",
    reasonCategory: "",
    referrerSource: "CPA",
    note: "",
  });
  // Field errors are shown together; formErr is for a failed save.
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f, v: string) => {
    setF((x) => ({ ...x, [k]: v }));
    setErrors((x) => {
      if (!x[k]) return x;
      const n = { ...x };
      delete n[k];
      return n;
    });
  };
  const fe = (id: string) => errors[id];

  function validate() {
    const e: Record<string, string> = {};
    if (!f.childFirstName.trim()) e.childFirstName = "Enter the child's first name.";
    if (!f.childSurname.trim()) e.childSurname = "Enter the child's surname.";
    if (!f.childDateOfBirth) e.childDateOfBirth = "Enter the date of birth.";
    if (!f.regionId) e.regionId = "Choose a region.";
    if (!f.careType) e.careType = "Choose day or night care.";
    if (!f.reasonCategory) e.reasonCategory = "Choose a reason.";
    return e;
  }

  async function submit() {
    const e = validate();
    setErrors(e);
    setFormErr(null);
    const first = Object.keys(e)[0];
    if (first) {
      document.getElementById(`ref-${first}`)?.focus();
      return;
    }
    setBusy(true);
    const res = await fetch("/api/referrals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...f, note: f.note.trim() || undefined }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (!res || !res.ok) {
      setBusy(false);
      setFormErr(data.error ?? "Could not save the referral. Try again.");
      return;
    }
    toast.success(`Referral ${data.reference} opened`);
    router.push(`/regulator/referrals/${data.id}`);
    router.refresh();
  }

  const select = (k: "regionId" | "careType" | "reasonCategory" | "referrerSource", label: string, options: { value: string; label: string }[]) => (
    <Field label={label} htmlFor={`ref-${k}`} required error={fe(k)}>
      <select id={`ref-${k}`} className="input" value={f[k]} onChange={(e) => set(k, e.target.value)} aria-invalid={!!errors[k] || undefined}>
        {k !== "referrerSource" && <option value="">Choose</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </Field>
  );

  return (
    <div className="card">
      <div className="grid grid-cols-1 gap-5 p-5 sm:p-6 md:grid-cols-2">
        <RequiredLegend className="md:col-span-2" />
        {formErr && (
          <p role="alert" className="flex items-start gap-2 rounded-md border border-danger-200 bg-danger-50 px-4 py-3 text-base text-danger-700 md:col-span-2">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            {formErr}
          </p>
        )}
        <Field label="Child's first name" htmlFor="ref-childFirstName" required error={fe("childFirstName")}>
          <Input id="ref-childFirstName" autoComplete="off" value={f.childFirstName} onChange={(e) => set("childFirstName", e.target.value)} aria-invalid={!!errors.childFirstName || undefined} />
        </Field>
        <Field label="Child's surname" htmlFor="ref-childSurname" required error={fe("childSurname")}>
          <Input id="ref-childSurname" autoComplete="off" value={f.childSurname} onChange={(e) => set("childSurname", e.target.value)} aria-invalid={!!errors.childSurname || undefined} />
        </Field>
        <Field label="Date of birth" htmlFor="ref-childDateOfBirth" required error={fe("childDateOfBirth")}>
          <Input id="ref-childDateOfBirth" type="date" max={today()} value={f.childDateOfBirth} onChange={(e) => set("childDateOfBirth", e.target.value)} aria-invalid={!!errors.childDateOfBirth || undefined} />
        </Field>
        {select("regionId", "Region", regions.map((r) => ({ value: r.id, label: `Region ${r.number} · ${r.name}` })))}
        {select("careType", "Care needed", [...CARE_TYPES])}
        {select("reasonCategory", "Reason", [...REFERRAL_REASONS])}
        {select("referrerSource", "Referred by", [...REFERRAL_SOURCES])}
        <Field label="Note" htmlFor="ref-note" optional className="md:col-span-2">
          <Textarea id="ref-note" rows={3} value={f.note} onChange={(e) => set("note", e.target.value)} />
        </Field>
      </div>
      <div className="flex justify-end rounded-b-xl border-t border-line bg-ink-50 px-5 py-4 sm:px-6">
        <Button onClick={submit} loading={busy} className="w-full sm:w-auto">
          <Send aria-hidden="true" />
          Open referral
        </Button>
      </div>
    </div>
  );
}
