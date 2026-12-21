"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  FileCheck2,
  Paperclip,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { fmtDate, fmtMoney } from "@/lib/format";
import { childDobError, SUBSIDY_DOC_ACCEPTED, SUBSIDY_DOC_LABEL, SUBSIDY_RULES } from "@/lib/subsidy";
import { phoneError } from "@/lib/phone";
import { SAMPLE_SUBSIDY_PARENT, sampleSubsidyChildren } from "@/lib/demo-samples";
import { ViewDocumentButton } from "@/components/ui/ViewDocumentButton";
import { DemoFillAllButton, DemoUploadButton } from "@/components/ui/DemoUploadButton";
import { DemoSampleDataButton } from "@/components/ui/DemoSampleDataButton";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, RequiredLegend, RequiredMark } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { AcceptedTip, InfoTip, TipLabel } from "@/components/ui/InfoTip";
import { StageTracker } from "@/components/ui/stage-tracker";
import { EmptyState } from "@/components/ui/empty-state";
import { isPlainObject } from "@/lib/drafts";
import { useWizardDraft } from "@/components/drafts/useWizardDraft";
import { DraftRestoredBanner, SaveDraftButton } from "@/components/drafts/DraftControls";

interface CentreOption {
  id: string;
  name: string;
  type: string;
  town: string;
  regionId: string;
  regionNumber: number | null;
  licenceNumber: string | null;
}

interface RegionOption {
  id: string;
  number: number;
  name: string;
  centres: number;
}

interface Child {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
}

const STEPS = [
  { id: "you", label: "You" },
  { id: "children", label: "Children" },
  { id: "centre", label: "Centre" },
  { id: "proof", label: "Proof" },
  { id: "review", label: "Review" },
];

type Errors = Record<string, string>;

const todayIso = () => new Date().toISOString().slice(0, 10);

/** The wizard's answers as saved in a draft (file names only, as in the form). */
interface SubsidyDraft {
  phone: string;
  employer: string;
  jobTitle: string;
  hours: string;
  children: Child[];
  region: string;
  query: string;
  centreId: string;
  idFile: string;
  workFile: string;
  birthFiles: string[];
}

const blankChild = (): Child => ({ firstName: "", lastName: "", dateOfBirth: "" });

/** Rebuild answers from a saved draft, or null if unusable. One birth certificate slot per child. */
function reviveSubsidy(raw: unknown, centreIds: Set<string>): SubsidyDraft | null {
  if (!isPlainObject(raw)) return null;
  const str = (v: unknown, max = 200) => (typeof v === "string" ? v.slice(0, max) : "");
  const kids = Array.isArray(raw.children)
    ? raw.children.slice(0, SUBSIDY_RULES.MAX_CHILDREN).map((c) =>
        isPlainObject(c) ? { firstName: str(c.firstName), lastName: str(c.lastName), dateOfBirth: str(c.dateOfBirth, 10) } : blankChild()
      )
    : [];
  const children = kids.length ? kids : [blankChild()];
  const savedBirth = Array.isArray(raw.birthFiles) ? raw.birthFiles : [];
  const centreId = str(raw.centreId, 40);
  return {
    phone: str(raw.phone, 40),
    employer: str(raw.employer),
    jobTitle: str(raw.jobTitle),
    hours: str(raw.hours, 4),
    children,
    region: str(raw.region, 8),
    query: str(raw.query),
    centreId: centreIds.has(centreId) ? centreId : "",
    idFile: str(raw.idFile),
    workFile: str(raw.workFile),
    birthFiles: children.map((_, i) => str(savedBirth[i])),
  };
}

/** Demo sample fill: the region whose officer is the demo CPA officer. */
const SAMPLE_REGION_ID = "R4";

export function SubsidyApplyWizard({
  parentName,
  perChild,
  months,
  regions,
  centres,
}: {
  parentName: string;
  perChild: number;
  months: number;
  regions: RegionOption[];
  centres: CentreOption[];
}) {
  const router = useRouter();
  const [step, setStep] = React.useState(0);
  const [errors, setErrors] = React.useState<Errors>({});
  const [submitting, setSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const headingRef = React.useRef<HTMLHeadingElement>(null);

  // Step 1
  const [phone, setPhone] = React.useState("");
  const [employer, setEmployer] = React.useState("");
  const [jobTitle, setJobTitle] = React.useState("");
  const [hours, setHours] = React.useState("");
  // Step 2
  const [children, setChildren] = React.useState<Child[]>([{ firstName: "", lastName: "", dateOfBirth: "" }]);
  // Step 3
  const [region, setRegion] = React.useState("");
  const [query, setQuery] = React.useState("");
  const [centreId, setCentreId] = React.useState("");
  // Step 4
  const [idFile, setIdFile] = React.useState("");
  const [workFile, setWorkFile] = React.useState("");
  const [birthFiles, setBirthFiles] = React.useState<string[]>([""]);

  const snapshot = (): SubsidyDraft => ({
    phone,
    employer,
    jobTitle,
    hours,
    children,
    region,
    query,
    centreId,
    idFile,
    workFile,
    birthFiles,
  });
  function apply(d: SubsidyDraft) {
    setPhone(d.phone);
    setEmployer(d.employer);
    setJobTitle(d.jobTitle);
    setHours(d.hours);
    setChildren(d.children);
    setRegion(d.region);
    setQuery(d.query);
    setCentreId(d.centreId);
    setIdFile(d.idFile);
    setWorkFile(d.workFile);
    setBirthFiles(d.birthFiles);
  }

  // Saved draft on the server, private to this parent: survives Back, refresh and sign-out.
  const draft = useWizardDraft<SubsidyDraft>({
    kind: "SUBSIDY",
    onRestore: (savedStep, raw) => {
      const d = reviveSubsidy(raw, new Set(centres.map((c) => c.id)));
      if (!d) return false;
      apply(d);
      setStep(savedStep);
      return true;
    },
  });
  // Once a draft exists, edits are saved quietly in the background.
  const { autosave, hasDraft } = draft;
  const current = JSON.stringify(snapshot());
  React.useEffect(() => {
    if (hasDraft && !submitting) autosave(step, JSON.parse(current) as SubsidyDraft, 1500);
  }, [current, step, hasDraft, submitting, autosave]);

  async function startAgain() {
    apply(reviveSubsidy({}, new Set())!);
    setErrors({});
    setStep(0);
    // Reset first, so the form is blank the moment the dialog closes; then delete the saved copy.
    await draft.discard();
  }

  const centre = centres.find((c) => c.id === centreId) ?? null;
  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return centres.filter(
      (c) =>
        (!region || c.regionId === region) &&
        (!q || c.name.toLowerCase().includes(q) || c.town.toLowerCase().includes(q))
    );
  }, [centres, region, query]);

  React.useEffect(() => {
    headingRef.current?.focus();
  }, [step]);

  /** Drops one field's error as soon as its value changes; Continue checks again. */
  function clearError(k: string) {
    setErrors((e) => {
      if (!(k in e)) return e;
      const n = { ...e };
      delete n[k];
      return n;
    });
  }
  function updateChild(i: number, patch: Partial<Child>) {
    setChildren((cs) => cs.map((c, j) => (j === i ? { ...c, ...patch } : c)));
    if ("firstName" in patch) clearError(`c${i}first`);
    if ("lastName" in patch) clearError(`c${i}last`);
    if ("dateOfBirth" in patch) clearError(`c${i}dob`);
  }
  function addChild() {
    setChildren((cs) => [...cs, { firstName: "", lastName: "", dateOfBirth: "" }]);
    setBirthFiles((fs) => [...fs, ""]);
  }
  function removeChild(i: number) {
    setChildren((cs) => cs.filter((_, j) => j !== i));
    setBirthFiles((fs) => fs.filter((_, j) => j !== i));
    // Errors are keyed by child position, which shifts after a removal.
    setErrors({});
  }

  /**
   * Demo helper: puts sample answers into the empty fields of the current step through the
   * same setters typing uses. Returns the first filled field's id (true for the centre choice),
   * or null if nothing was empty.
   */
  function fillSample(): string | true | null {
    const filled: string[] = [];
    if (step === 0) {
      const fields: [string, string, (v: string) => void, string][] = [
        [phone, SAMPLE_SUBSIDY_PARENT.phone, setPhone, "phone"],
        [employer, SAMPLE_SUBSIDY_PARENT.employer, setEmployer, "employer"],
        [jobTitle, SAMPLE_SUBSIDY_PARENT.jobTitle, setJobTitle, "jobTitle"],
        [hours, SAMPLE_SUBSIDY_PARENT.hours, setHours, "hours"],
      ];
      for (const [value, sample, setter, id] of fields) {
        if (value.trim()) continue;
        setter(sample);
        filled.push(id);
      }
    }
    if (step === 1) {
      const samples = sampleSubsidyChildren();
      children.forEach((c, i) => {
        const sample = samples[i % samples.length];
        const patch: Partial<Child> = {};
        const ids = { firstName: `c${i}first`, lastName: `c${i}last`, dateOfBirth: `c${i}dob` } as const;
        for (const k of ["firstName", "lastName", "dateOfBirth"] as const) {
          if (c[k].trim()) continue;
          patch[k] = sample[k];
          filled.push(ids[k]);
        }
        if (Object.keys(patch).length) updateChild(i, patch);
      });
    }
    if (step === 2 && !centreId) {
      // With no region chosen, pick a Region 4 centre: the demo CPA officer covers Region 4,
      // so the sample case reaches them. A region the user chose is kept.
      const pool = region ? filtered : filtered.filter((c) => c.regionId === SAMPLE_REGION_ID);
      const pick = pool[0] ?? filtered[0];
      if (pick) {
        if (!region) setRegion(pick.regionId);
        setCentreId(pick.id);
        setErrors({});
        return true;
      }
    }
    if (!filled.length) return null;
    setErrors({});
    return filled[0];
  }

  function validate(s: number): Errors {
    const e: Errors = {};
    if (s === 0) {
      const pe = phoneError(phone);
      if (pe) e.phone = pe;
      if (employer.trim().length < 2) e.employer = "Enter your employer";
      if (jobTitle.trim().length < 2) e.jobTitle = "Enter your job";
      const h = Number(hours);
      if (!Number.isInteger(h) || h < 1 || h > 100) e.hours = "Enter hours from 1 to 100";
    }
    if (s === 1) {
      children.forEach((c, i) => {
        if (!c.firstName.trim()) e[`c${i}first`] = "Enter a first name";
        if (!c.lastName.trim()) e[`c${i}last`] = "Enter a last name";
        const dobError = childDobError(c.dateOfBirth);
        if (dobError) e[`c${i}dob`] = dobError;
      });
    }
    if (s === 2 && !centreId) e.centre = "Choose a centre";
    if (s === 3) {
      if (!idFile) e.idFile = "Add a file";
      if (!workFile) e.workFile = "Add a file";
      birthFiles.forEach((f, i) => {
        if (!f) e[`b${i}`] = "Add a file";
      });
    }
    return e;
  }

  function next() {
    const e = validate(step);
    setErrors(e);
    if (Object.keys(e).length) return;
    const to = Math.min(step + 1, STEPS.length - 1);
    draft.autosave(to, snapshot());
    setStep(to);
  }
  function back() {
    setErrors({});
    setStep((s) => Math.max(s - 1, 0));
  }
  function goTo(s: number) {
    setErrors({});
    setStep(s);
  }

  async function submit() {
    for (let s = 0; s < 4; s++) {
      const e = validate(s);
      if (Object.keys(e).length) {
        setErrors(e);
        setStep(s);
        return;
      }
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/caps/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          parentPhone: phone.trim(),
          employerName: employer.trim(),
          jobTitle: jobTitle.trim(),
          hoursPerWeek: Number(hours),
          children: children.map((c) => ({
            firstName: c.firstName.trim(),
            lastName: c.lastName.trim(),
            dateOfBirth: c.dateOfBirth,
          })),
          centreId,
          documents: { parentId: idFile, proofOfWork: workFile, birthCertificates: birthFiles },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
      await draft.clear();
      router.push(`/parent/subsidy/${data.id}?submitted=1`);
      router.refresh();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setSubmitting(false);
    }
  }

  const total = perChild * children.length;
  const err = (k: string) => errors[k];
  const invalid = (k: string) => (errors[k] ? { "aria-invalid": true, "aria-describedby": `${k}-error` } : {});

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-display-sm">Apply for the childcare subsidy</h1>

      <StageTracker stages={STEPS} currentIndex={step} />

      <Card className="overflow-hidden">
        {draft.restoredFrom && <DraftRestoredBanner from={draft.restoredFrom} onStartAgain={startAgain} />}
        <CardContent className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 ref={headingRef} tabIndex={-1} className="text-2xl font-semibold outline-none">
              {["About you", "Your children", "Choose a centre", "Upload proof", "Check and submit"][step]}
            </h2>
            {/* Demo helpers: see DEMO_HELPERS in src/lib/demo.ts. */}
            {step <= 2 && <DemoSampleDataButton onFill={fillSample} />}
            {step === 3 && (
              <DemoFillAllButton
                disabled={Boolean(idFile && workFile && children.every((_, i) => birthFiles[i]))}
                fillAll={async (load) => {
                  if (!idFile) setIdFile(fileValue(await load("parent_id")));
                  if (!workFile) setWorkFile(fileValue(await load("proof_of_work")));
                  setErrors({});
                  for (let i = 0; i < children.length; i++) {
                    if (birthFiles[i]) continue;
                    const v = fileValue(await load(`birth_certificate_${i + 1}`));
                    setBirthFiles((fs) => fs.map((x, j) => (j === i ? v : x)));
                  }
                }}
              />
            )}
          </div>
          {(step === 0 || step === 1 || step === 3) && <RequiredLegend className="-mt-4" />}

          {/* ── Step 1: parent and work ── */}
          {step === 0 && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field label="Name" htmlFor="name" className="sm:col-span-2">
                <Input id="name" value={parentName} readOnly disabled />
              </Field>
              <Field label="Phone" htmlFor="phone" required error={err("phone")}>
                <Input
                  id="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="+592"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    clearError("phone");
                  }}
                  {...invalid("phone")}
                />
              </Field>
              <Field
                label="Employer"
                htmlFor="employer"
                required
                error={err("employer")}
                info="The subsidy is for working parents. Self-employed? Enter your business name."
              >
                <Input
                  id="employer"
                  autoComplete="organization"
                  value={employer}
                  onChange={(e) => {
                    setEmployer(e.target.value);
                    clearError("employer");
                  }}
                  {...invalid("employer")}
                />
              </Field>
              <Field label="Job" htmlFor="jobTitle" required error={err("jobTitle")}>
                <Input
                  id="jobTitle"
                  autoComplete="organization-title"
                  value={jobTitle}
                  onChange={(e) => {
                    setJobTitle(e.target.value);
                    clearError("jobTitle");
                  }}
                  {...invalid("jobTitle")}
                />
              </Field>
              <Field label="Hours worked per week" htmlFor="hours" required error={err("hours")}>
                <Input
                  id="hours"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={100}
                  value={hours}
                  onChange={(e) => {
                    setHours(e.target.value);
                    clearError("hours");
                  }}
                  {...invalid("hours")}
                />
              </Field>
            </div>
          )}

          {/* ── Step 2: children ── */}
          {step === 1 && (
            <div className="space-y-5">
              {children.map((c, i) => (
                <fieldset key={i} className="rounded-lg border border-line p-4 sm:p-5">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <legend className="text-lg font-semibold">Child {i + 1}</legend>
                    {children.length > 1 && (
                      <Button variant="ghost" size="sm" onClick={() => removeChild(i)} className="min-h-[3rem]">
                        <Trash2 aria-hidden="true" /> Remove
                      </Button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <Field label="First name" htmlFor={`c${i}first`} required error={err(`c${i}first`)}>
                      <Input
                        id={`c${i}first`}
                        value={c.firstName}
                        onChange={(e) => updateChild(i, { firstName: e.target.value })}
                        {...invalid(`c${i}first`)}
                      />
                    </Field>
                    <Field label="Last name" htmlFor={`c${i}last`} required error={err(`c${i}last`)}>
                      <Input
                        id={`c${i}last`}
                        value={c.lastName}
                        onChange={(e) => updateChild(i, { lastName: e.target.value })}
                        {...invalid(`c${i}last`)}
                      />
                    </Field>
                    <Field label="Date of birth" htmlFor={`c${i}dob`} required error={err(`c${i}dob`)}>
                      <Input
                        id={`c${i}dob`}
                        type="date"
                        max={todayIso()}
                        value={c.dateOfBirth}
                        onChange={(e) => updateChild(i, { dateOfBirth: e.target.value })}
                        {...invalid(`c${i}dob`)}
                      />
                    </Field>
                  </div>
                </fieldset>
              ))}
              {children.length < SUBSIDY_RULES.MAX_CHILDREN && (
                <Button variant="secondary" onClick={addChild} className="w-full sm:w-auto">
                  <Plus aria-hidden="true" /> Add a child
                </Button>
              )}
            </div>
          )}

          {/* ── Step 3: licensed centre ── */}
          {step === 2 && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Region" htmlFor="region">
                  <select id="region" className="input" value={region} onChange={(e) => setRegion(e.target.value)}>
                    <option value="">All regions</option>
                    {regions.map((r) => (
                      <option key={r.id} value={r.id}>
                        Region {r.number} · {r.name} ({r.centres})
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Search" htmlFor="q">
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted"
                      aria-hidden="true"
                    />
                    <Input
                      id="q"
                      type="search"
                      placeholder="Centre or town"
                      className="pl-11"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </div>
                </Field>
              </div>

              {err("centre") && (
                <p id="centre-error" role="alert" className="text-[0.9375rem] font-medium text-danger-700">
                  {err("centre")}
                </p>
              )}

              {filtered.length === 0 ? (
                <EmptyState icon={<Building2 />} title="No licensed centres found" />
              ) : (
                <div role="radiogroup" aria-label="Licensed centres" aria-required="true" className="space-y-3">
                  {filtered.map((c) => {
                    const selected = c.id === centreId;
                    return (
                      <label
                        key={c.id}
                        className={cn(
                          "flex min-h-[3.5rem] cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors",
                          "focus-within:ring-2 focus-within:ring-[rgb(var(--ring))]",
                          selected ? "border-primary bg-brand-50 ring-1 ring-primary" : "border-line hover:bg-ink-50"
                        )}
                      >
                        <input
                          type="radio"
                          name="centre"
                          value={c.id}
                          aria-labelledby={`centre-${c.id}-name`}
                          aria-describedby={`centre-${c.id}-info`}
                          checked={selected}
                          onChange={() => {
                            setCentreId(c.id);
                            clearError("centre");
                          }}
                          className="mt-1 h-5 w-5 shrink-0 accent-[rgb(var(--primary))]"
                        />
                        <span className="min-w-0 flex-1">
                          <span id={`centre-${c.id}-name`} className="block text-lg font-semibold text-foreground">{c.name}</span>
                          <span id={`centre-${c.id}-info`} className="block text-[0.9375rem] text-ink-700">
                            {c.type} · {c.town} · Region {c.regionNumber ?? "—"}
                          </span>
                        </span>
                        {selected && <Check className="mt-1 h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />}
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ── Step 4: proof (file names only) ── */}
          {step === 3 && (
            <div className="space-y-4">
              <FilePick
                id="idFile"
                sample="parent_id"
                label={SUBSIDY_DOC_LABEL.PARENT_ID}
                accepted={SUBSIDY_DOC_ACCEPTED.PARENT_ID}
                value={idFile}
                onPick={(f) => {
                  setIdFile(f);
                  clearError("idFile");
                }}
                error={err("idFile")}
              />
              <FilePick
                id="workFile"
                sample="proof_of_work"
                label={SUBSIDY_DOC_LABEL.PROOF_OF_WORK}
                accepted={SUBSIDY_DOC_ACCEPTED.PROOF_OF_WORK}
                value={workFile}
                onPick={(f) => {
                  setWorkFile(f);
                  clearError("workFile");
                }}
                error={err("workFile")}
              />
              {children.map((c, i) => (
                <FilePick
                  key={i}
                  id={`b${i}`}
                  sample={`birth_certificate_${i + 1}`}
                  label={`${SUBSIDY_DOC_LABEL.BIRTH_CERTIFICATE}: ${c.firstName.trim() || `child ${i + 1}`}`}
                  accepted={SUBSIDY_DOC_ACCEPTED.BIRTH_CERTIFICATE}
                  value={birthFiles[i] ?? ""}
                  onPick={(f) => {
                    setBirthFiles((fs) => fs.map((x, j) => (j === i ? f : x)));
                    clearError(`b${i}`);
                  }}
                  error={err(`b${i}`)}
                />
              ))}
            </div>
          )}

          {/* ── Step 5: review ── */}
          {step === 4 && (
            <div className="space-y-5">
              <div className="rounded-lg border border-brand-200 bg-brand-50 p-4 sm:p-5">
                <p className="flex items-center gap-1 text-[0.9375rem] font-medium text-brand-800">
                  If approved
                  <InfoTip label="About the amount">
                    {fmtMoney(perChild)} for each child, for {months} months, paid for care at the centre you chose.
                  </InfoTip>
                </p>
                <p className="tabular mt-1 text-2xl font-semibold text-foreground">
                  {fmtMoney(total)}
                  <span className="ml-2 text-lg font-medium text-ink-700">
                    {fmtMoney(perChild)} × {children.length} · {months} months
                  </span>
                </p>
              </div>

              <ReviewBlock title="About you" onEdit={() => goTo(0)}>
                <p>{parentName}</p>
                <p>{phone}</p>
                <p>
                  {jobTitle}, {employer} · {hours} hours a week
                </p>
              </ReviewBlock>
              <ReviewBlock title="Children" onEdit={() => goTo(1)}>
                {children.map((c, i) => (
                  <p key={i}>
                    {c.firstName} {c.lastName} · born {fmtDate(`${c.dateOfBirth}T12:00:00`)}
                  </p>
                ))}
              </ReviewBlock>
              <ReviewBlock title="Centre" onEdit={() => goTo(2)}>
                {centre ? (
                  <>
                    <p className="font-medium">{centre.name}</p>
                    <p>
                      {centre.type} · {centre.town} · Region {centre.regionNumber ?? "—"}
                    </p>
                  </>
                ) : (
                  <p>—</p>
                )}
              </ReviewBlock>
              <ReviewBlock title="Proof" onEdit={() => goTo(3)}>
                {[idFile, workFile, ...birthFiles].map((f, i) => (
                  <p key={i} className="flex min-w-0 items-center gap-2">
                    <FileCheck2 className="h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
                    <span className="truncate">{f}</span>
                  </p>
                ))}
              </ReviewBlock>

              {submitError && (
                <p role="alert" className="rounded-md border border-danger-200 bg-danger-50 p-3 font-medium text-danger-700">
                  {submitError}
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Button variant="secondary" size="lg" onClick={back} disabled={step === 0 || submitting} className="w-full sm:w-auto sm:min-w-[10rem]">
          <ArrowLeft aria-hidden="true" /> Back
        </Button>
        <div className="flex w-full flex-col-reverse gap-3 sm:w-auto sm:flex-row sm:items-center">
          <SaveDraftButton
            onSave={() => void draft.saveNow(step, snapshot())}
            status={draft.status}
            savedAt={draft.savedAt}
            disabled={!draft.ready || submitting}
            size="lg"
          />
          {step < STEPS.length - 1 ? (
            <Button size="lg" onClick={next} disabled={!draft.ready} className="w-full sm:w-auto sm:min-w-[10rem]">
              Continue <ArrowRight aria-hidden="true" />
            </Button>
          ) : (
            <Button size="lg" onClick={submit} loading={submitting} disabled={!draft.ready} className="w-full sm:w-auto sm:min-w-[10rem]">
              Submit
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Only the file name is kept (demo). Shared by the file input and the demo sample button. */
function fileValue(f: File): string {
  return f.name.slice(0, 200);
}

function FilePick({
  id,
  sample,
  label,
  accepted,
  value,
  onPick,
  error,
}: {
  id: string;
  /** Demo sample file name, kept independent of the label. */
  sample: string;
  label: string;
  accepted: string;
  value: string;
  onPick: (name: string) => void;
  error?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between",
        error ? "border-danger-500" : "border-line"
      )}
    >
      <div className="min-w-0">
        <p className="text-lg font-medium text-foreground">
            <TipLabel text={label} after={<RequiredMark />} tip={<AcceptedTip name={label} accepted={accepted} className="-my-1 ml-0.5" />} />
          </p>
        {value ? (
          <p className="flex min-w-0 items-center gap-1.5 text-[0.9375rem] text-brand-700">
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{value}</span>
          </p>
        ) : (
          error && (
            <p id={`${id}-error`} role="alert" className="text-[0.9375rem] font-medium text-danger-700">
              {error}
            </p>
          )
        )}
      </div>
      <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
      {value && <ViewDocumentButton name={`${label}: ${value}`} size="md" />}
      {!value && <DemoUploadButton field={sample} label={label} onFile={(f) => onPick(fileValue(f))} />}
      <label
        htmlFor={id}
        className="btn-outline w-full cursor-pointer focus-within:ring-2 focus-within:ring-[rgb(var(--ring))] sm:w-auto"
      >
        <Paperclip className="h-5 w-5" aria-hidden="true" />
        {value ? "Change" : "Choose file"}
        <input
          id={id}
          type="file"
          accept="image/*,.pdf"
          className="sr-only"
          aria-required="true"
          aria-invalid={error ? true : undefined}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onPick(fileValue(f));
          }}
        />
      </label>
      </div>
    </div>
  );
}

function ReviewBlock({ title, onEdit, children }: { title: string; onEdit: () => void; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-line p-4 sm:p-5">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">{title}</h3>
        <Button variant="ghost" size="sm" onClick={onEdit} className="min-h-[3rem]">
          <Pencil aria-hidden="true" /> Change
        </Button>
      </div>
      <div className="space-y-1 break-words text-base text-ink-700">{children}</div>
    </section>
  );
}
