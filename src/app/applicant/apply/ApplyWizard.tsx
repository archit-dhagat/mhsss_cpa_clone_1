"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  Home,
  Moon,
  Paperclip,
  Save,
  Send,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { ViewDocumentButton } from "@/components/ui/ViewDocumentButton";
import { DemoFillAllButton, DemoUploadButton } from "@/components/ui/DemoUploadButton";
import { DemoSampleDataButton } from "@/components/ui/DemoSampleDataButton";
import { Button } from "@/components/ui/button";
import { Field, RequiredLegend, RequiredMark } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { AcceptedTip, InfoTip, TipLabel } from "@/components/ui/InfoTip";
import { StageTracker } from "@/components/ui/stage-tracker";
import { LICENCE_TYPE_LABEL, type LicenceType } from "@/lib/guyana";
import { requiredDocs } from "@/lib/documents";
import { ApiError, CAPACITY_MAX, CENTRE_NAME_MAX, saveErrorFor, validateLicenceStep } from "./validate";
import { SAMPLE_CENTRE, SAMPLE_CENTRE_CHILDREN, SAMPLE_OPERATOR } from "@/lib/demo-samples";
import { isPlainObject } from "@/lib/drafts";
import { useWizardDraft } from "@/components/drafts/useWizardDraft";
import { DraftRestoredBanner, SaveDraftButton } from "@/components/drafts/DraftControls";

export interface WizardRegion {
  id: string;
  number: number;
  name: string;
}

const STEPS = [
  { id: "type", label: "Type" },
  { id: "centre", label: "Centre" },
  { id: "children", label: "Children" },
  { id: "operator", label: "Operator" },
  { id: "documents", label: "Documents" },
  { id: "review", label: "Review" },
];

const TYPE_ICON: Record<LicenceType, React.ReactNode> = {
  DAY_CARE: <Building2 className="h-6 w-6" />,
  NIGHT_CARE: <Moon className="h-6 w-6" />,
  HOME_BASED: <Home className="h-6 w-6" />,
};

/** What each type of care means. Plain definitions; the CPA confirms the exact rules. */
const TYPE_TIP: Record<LicenceType, string> = {
  DAY_CARE:
    "A centre in a dedicated building that cares for children during the day, usually while parents work.",
  NIGHT_CARE:
    "A centre that cares for children in the evening or overnight, for parents who work night shifts.",
  HOME_BASED:
    "Care for a small group of children in the carer's own home.",
};

/** Age bands used in the Guyana regulations (0–1, 1–2, 2–3, 3–5 years). */
const AGE_GROUPS = ["0–1 years", "1–2 years", "2–3 years", "3–5 years"];

/** Operator types. PLACEHOLDER: the CPA's own categories are to be confirmed. */
const OPERATOR_TYPES = [
  { value: "INDIVIDUAL", label: "Individual" },
  { value: "BUSINESS", label: "Business" },
  { value: "ORGANISATION", label: "Church, NGO or community group" },
];

interface ChosenFile {
  fileName: string;
  sizeBytes: number;
}

interface WizardData {
  licenseType: LicenceType | "";
  centerName: string;
  regionId: string;
  city: string;
  addressLine1: string;
  proposedCapacity: string;
  ages: string[];
  daysOfOperation: string;
  hoursOfOperation: string;
  ownershipType: string;
  contactPhone: string;
  contactEmail: string;
}

const blankData = (): WizardData => ({
  licenseType: "",
  centerName: "",
  regionId: "",
  city: "",
  addressLine1: "",
  proposedCapacity: "",
  ages: [],
  daysOfOperation: "Monday – Friday",
  hoursOfOperation: "",
  ownershipType: "INDIVIDUAL",
  contactPhone: "",
  contactEmail: "",
});

/** Steps before Documents are saved as a draft; from Documents on, Save draft creates the application. */
const DOCUMENTS_STEP = 4;

interface LicenceDraft {
  data: WizardData;
  files: Record<string, ChosenFile>;
}

/** Rebuild answers from a saved draft, or null if unusable. Uploaded files are names only (demo). */
function reviveLicence(raw: unknown): LicenceDraft | null {
  if (!isPlainObject(raw) || !isPlainObject(raw.data)) return null;
  const d = raw.data;
  const b = blankData();
  const str = (k: keyof WizardData, max = 200) => (typeof d[k] === "string" ? (d[k] as string).slice(0, max) : (b[k] as string));
  const lt = d.licenseType;
  const files: Record<string, ChosenFile> = {};
  if (isPlainObject(raw.files)) {
    for (const [code, f] of Object.entries(raw.files)) {
      if (/^[a-z0-9_]{1,60}$/i.test(code) && isPlainObject(f) && typeof f.fileName === "string") {
        files[code] = { fileName: f.fileName.slice(0, 200), sizeBytes: typeof f.sizeBytes === "number" ? f.sizeBytes : 0 };
      }
    }
  }
  return {
    data: {
      licenseType: typeof lt === "string" && lt in LICENCE_TYPE_LABEL ? (lt as LicenceType) : "",
      centerName: str("centerName", 160),
      regionId: str("regionId", 8),
      city: str("city", 120),
      addressLine1: str("addressLine1"),
      proposedCapacity: str("proposedCapacity", 6),
      ages: Array.isArray(d.ages) ? d.ages.filter((a): a is string => AGE_GROUPS.includes(a as string)) : [],
      daysOfOperation: str("daysOfOperation", 80),
      hoursOfOperation: str("hoursOfOperation", 80),
      ownershipType: OPERATOR_TYPES.some((o) => o.value === d.ownershipType) ? (d.ownershipType as string) : b.ownershipType,
      contactPhone: str("contactPhone", 40),
      contactEmail: str("contactEmail", 160),
    },
    files,
  };
}

export function ApplyWizard({ regions }: { regions: WizardRegion[] }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [err, setErr] = useState<string | undefined>();
  // The input the current problem is about: its message shows under it instead of in the banner.
  const [errField, setErrField] = useState<string | undefined>();
  const [busy, setBusy] = useState<"submit" | "draft" | null>(null);
  // Kept once the draft exists so a retry never creates a second application.
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState<Set<string>>(new Set());
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  const [data, setData] = useState<WizardData>(blankData);
  const [files, setFiles] = useState<Record<string, ChosenFile>>({});

  // Saved draft on the server, private to this provider: survives Back, refresh and sign-out.
  // It is deleted as soon as the application itself is created (Save draft from Documents on, or Submit).
  const draft = useWizardDraft<LicenceDraft>({
    kind: "LICENCE",
    onRestore: (savedStep, raw) => {
      const d = reviveLicence(raw);
      if (!d) return false;
      setData(d.data);
      setFiles(d.files);
      setStep(savedStep);
      return true;
    },
  });
  // Once a draft exists, edits are saved quietly in the background.
  const { autosave, hasDraft } = draft;
  useEffect(() => {
    if (hasDraft && !createdId && busy === null) autosave(step, { data, files }, 1500);
  }, [data, files, step, hasDraft, createdId, busy, autosave]);

  async function startAgain() {
    setData(blankData());
    setFiles({});
    setErr(undefined);
    setErrField(undefined);
    setStep(0);
    // Reset first, so the form is blank the moment the dialog closes; then delete the saved copy.
    await draft.discard();
  }

  const docs = data.licenseType ? requiredDocs(data.licenseType) : [];
  const docsMissing = docs.filter((d) => !files[d.code]).length;
  const docsReady = docs.length > 0 && docsMissing === 0;
  const region = regions.find((r) => r.id === data.regionId);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step]);

  // Demo: only the file name and size are recorded; the file itself is not uploaded.
  function pickFile(code: string, f: File) {
    setFiles((m) => ({ ...m, [code]: { fileName: f.name, sizeBytes: f.size } }));
  }

  function set<K extends keyof WizardData>(k: K, v: WizardData[K]) {
    setData((d) => ({ ...d, [k]: v }));
    // The message describes the step's first problem; editing a field clears it until Continue re-checks.
    setErr(undefined);
    setErrField(undefined);
  }

  function showProblem(p: { field?: string; message: string } | undefined) {
    setErr(p?.message);
    setErrField(p?.field);
  }
  /** Error props for the input with this id: the message under it, and the red border. */
  const fieldError = (id: string) => (errField === id ? err : undefined);
  const invalid = (id: string) =>
    errField === id ? { "aria-invalid": true as const, "aria-describedby": `${id}-error` } : {};

  /**
   * Demo helper: puts sample answers into the empty fields of the current step through set(),
   * like typing. Returns the first filled field's id (true if only the age tiles), or null if nothing
   * was empty. Type of care and operator are left to the user.
   */
  function fillSample(): string | true | null {
    const filled: string[] = [];
    if (step === 1) {
      const fill = (k: keyof typeof SAMPLE_CENTRE, id: string) => {
        if (data[k].trim()) return;
        set(k, SAMPLE_CENTRE[k]);
        filled.push(id);
      };
      fill("centerName", "w-name");
      if (!data.regionId && regions.length) {
        set("regionId", (regions.find((r) => r.number === 4) ?? regions[0]).id);
        filled.push("w-region");
      }
      fill("city", "w-city");
      fill("addressLine1", "w-address");
    }
    if (step === 2) {
      if (!data.proposedCapacity.trim()) {
        set("proposedCapacity", SAMPLE_CENTRE_CHILDREN.proposedCapacity);
        filled.push("w-capacity");
      }
      if (data.ages.length === 0) {
        set("ages", AGE_GROUPS.slice(2));
        filled.push("w-ages");
      }
      if (!data.daysOfOperation.trim()) {
        set("daysOfOperation", "Monday – Friday");
        filled.push("w-days");
      }
      if (!data.hoursOfOperation.trim()) {
        set("hoursOfOperation", data.licenseType === "NIGHT_CARE" ? SAMPLE_CENTRE_CHILDREN.nightHours : SAMPLE_CENTRE_CHILDREN.dayHours);
        filled.push("w-hours");
      }
    }
    if (step === 3) {
      if (!data.contactPhone.trim()) {
        set("contactPhone", SAMPLE_OPERATOR.contactPhone);
        filled.push("w-phone");
      }
      if (!data.contactEmail.trim()) {
        set("contactEmail", SAMPLE_OPERATOR.contactEmail);
        filled.push("w-email");
      }
    }
    // The age-group tiles have no single field to focus; focus the next filled field instead.
    return filled.find((id) => id !== "w-ages") ?? (filled.length ? true : null);
  }

  const validate = (i: number) => validateLicenceStep(i, data);

  function next() {
    const e = validate(step);
    showProblem(e);
    if (e) return;
    const to = Math.min(step + 1, STEPS.length - 1);
    if (!createdId) draft.autosave(to, { data, files });
    setStep(to);
  }

  function back() {
    showProblem(undefined);
    setStep((s) => Math.max(0, s - 1));
  }

  async function postJson(url: string, body?: unknown) {
    const res = await fetch(url, {
      method: "POST",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new ApiError(json.error || "Request failed", res.status, json.issues ?? {});
    return json;
  }

  async function finish(mode: "submit" | "draft") {
    for (let i = 0; i < 4; i++) {
      const e = validate(i);
      if (e) {
        showProblem(e);
        setStep(i);
        return;
      }
    }
    setBusy(mode);
    showProblem(undefined);
    let id = createdId;
    try {
      if (!id) {
        const json = await postJson("/api/applications", {
          licenseType: data.licenseType,
          centerName: data.centerName.trim(),
          regionId: data.regionId,
          city: data.city.trim(),
          addressLine1: data.addressLine1.trim(),
          proposedCapacity: Number(data.proposedCapacity),
          proposedAges: data.ages.join(", "),
          daysOfOperation: data.daysOfOperation.trim() || undefined,
          hoursOfOperation: data.hoursOfOperation.trim() || undefined,
          ownershipType: data.ownershipType,
          contactPhone: data.contactPhone.trim(),
          contactEmail: data.contactEmail.trim() || undefined,
        });
        id = json.id as string;
        setCreatedId(id);
        // The application now holds these answers: drop the wizard draft so it is never shown twice.
        await draft.clear();
      }
      const done = new Set(uploaded);
      for (const [kind, f] of Object.entries(files)) {
        if (done.has(kind)) continue;
        await postJson(`/api/applications/${id}/documents`, { kind, fileName: f.fileName, sizeBytes: f.sizeBytes });
        done.add(kind);
        setUploaded(new Set(done));
      }
      if (mode === "submit") await postJson(`/api/applications/${id}/submit`);
      router.push(`/applicant/applications/${id}`);
      router.refresh();
    } catch (e) {
      setBusy(null);
      if (id) {
        // The draft exists: finish on the application page, which has the checklist and submit button.
        router.push(`/applicant/applications/${id}`);
        router.refresh();
        return;
      }
      // The server's own message when it answered; the connection message only for network failures.
      const p = saveErrorFor(e);
      showProblem(p);
      if (p.step !== undefined) setStep(p.step);
    }
  }

  return (
    <div className="card">
      {draft.restoredFrom && <DraftRestoredBanner from={draft.restoredFrom} onStartAgain={startAgain} />}
      <div className="border-b border-line px-5 py-5 sm:px-6">
        <StageTracker stages={STEPS} currentIndex={step} />
      </div>

      <div className="p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 ref={headingRef} tabIndex={-1} className="text-xl font-semibold text-foreground outline-none">
            {
              [
                "What type of care?",
                "About the centre",
                "Children and hours",
                "Operator and contact",
                "Documents",
                "Check and submit",
              ][step]
            }
          </h2>
          {/* Demo helper: see DEMO_HELPERS in src/lib/demo.ts. */}
          {step >= 1 && step <= 3 && <DemoSampleDataButton onFill={fillSample} />}
        </div>
        {step >= 1 && step <= 4 && <RequiredLegend className="-mt-3 mb-5" />}

        {err && !errField && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-3 rounded-md border border-danger-200 bg-danger-50 px-4 py-3 text-base text-danger-700"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{err}</span>
          </div>
        )}

        {step === 0 && (
          <div role="group" aria-label="Type of care" className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {(Object.keys(LICENCE_TYPE_LABEL) as LicenceType[]).map((t) => (
              <Tile
                key={t}
                selected={data.licenseType === t}
                onClick={() => set("licenseType", t)}
                icon={TYPE_ICON[t]}
                label={LICENCE_TYPE_LABEL[t]}
                large
                tip={TYPE_TIP[t]}
              />
            ))}
          </div>
        )}

        {step === 1 && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Field label="Centre name" htmlFor="w-name" required error={fieldError("w-name")} className="md:col-span-2">
              <Input
                id="w-name"
                value={data.centerName}
                maxLength={CENTRE_NAME_MAX}
                onChange={(e) => set("centerName", e.target.value)}
                autoComplete="organization"
                {...invalid("w-name")}
              />
            </Field>
            <Field label="Region" htmlFor="w-region" required error={fieldError("w-region")}>
              <select
                id="w-region"
                className="input"
                {...invalid("w-region")}
                value={data.regionId}
                onChange={(e) => set("regionId", e.target.value)}
              >
                <option value="">Choose a region</option>
                {regions.map((r) => (
                  <option key={r.id} value={r.id}>
                    Region {r.number} · {r.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Town or village" htmlFor="w-city" required error={fieldError("w-city")}>
              <Input id="w-city" value={data.city} onChange={(e) => set("city", e.target.value)} {...invalid("w-city")} />
            </Field>
            <Field label="Address" htmlFor="w-address" required info="Lot number and street, as on your proof of ownership or lease." error={fieldError("w-address")} className="md:col-span-2">
              <Input
                id="w-address"
                {...invalid("w-address")}
                value={data.addressLine1}
                onChange={(e) => set("addressLine1", e.target.value)}
                autoComplete="street-address"
              />
            </Field>
          </div>
        )}

        {step === 2 && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Field label="Number of children" htmlFor="w-capacity" required info="The most children in your care at one time." error={fieldError("w-capacity")}>
              <Input
                id="w-capacity"
                type="number"
                inputMode="numeric"
                min={1}
                max={CAPACITY_MAX}
                {...invalid("w-capacity")}
                value={data.proposedCapacity}
                onChange={(e) => set("proposedCapacity", e.target.value)}
              />
            </Field>
            <div className="hidden md:block" />
            <div role="group" aria-labelledby="w-ages-label" className="md:col-span-2">
              <p id="w-ages-label" className="mb-1.5 text-base font-medium text-foreground">
                Age groups
                <RequiredMark />
              </p>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {AGE_GROUPS.map((a) => (
                  <Tile
                    key={a}
                    selected={data.ages.includes(a)}
                    onClick={() =>
                      set("ages", data.ages.includes(a) ? data.ages.filter((x) => x !== a) : [...data.ages, a])
                    }
                    label={a}
                  />
                ))}
              </div>
              {fieldError("w-ages") && (
                <p id="w-ages-error" role="alert" className="mt-1.5 text-[0.9375rem] font-medium text-danger-700">
                  {fieldError("w-ages")}
                </p>
              )}
            </div>
            <Field label="Days open" htmlFor="w-days" optional>
              <Input id="w-days" value={data.daysOfOperation} onChange={(e) => set("daysOfOperation", e.target.value)} />
            </Field>
            <Field label="Hours open" htmlFor="w-hours" optional>
              <Input
                id="w-hours"
                value={data.hoursOfOperation}
                placeholder={data.licenseType === "NIGHT_CARE" ? "18:00 – 06:00" : "07:00 – 17:30"}
                onChange={(e) => set("hoursOfOperation", e.target.value)}
              />
            </Field>
          </div>
        )}

        {step === 3 && (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Field label="Operator" htmlFor="w-operator" className="md:col-span-2">
              <select
                id="w-operator"
                className="input"
                value={data.ownershipType}
                onChange={(e) => set("ownershipType", e.target.value)}
              >
                {OPERATOR_TYPES.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Phone" htmlFor="w-phone" required error={fieldError("w-phone")}>
              <Input
                id="w-phone"
                {...invalid("w-phone")}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="+592"
                value={data.contactPhone}
                onChange={(e) => set("contactPhone", e.target.value)}
              />
            </Field>
            <Field label="Email" htmlFor="w-email" optional error={fieldError("w-email")}>
              <Input
                id="w-email"
                {...invalid("w-email")}
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                value={data.contactEmail}
                onChange={(e) => set("contactEmail", e.target.value)}
              />
            </Field>
          </div>
        )}

        {step === 4 && (
          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-1 text-base text-muted">
                {docs.filter((d) => files[d.code]).length} of {docs.length} added
              </p>
              {/* Demo helper: see DEMO_HELPERS in src/lib/demo.ts. */}
              <DemoFillAllButton
                disabled={docsReady}
                fillAll={async (load) => {
                  for (const d of docs) if (!files[d.code]) pickFile(d.code, await load(d.code));
                }}
              />
            </div>
            {docsMissing > 0 && (
              <p
                role="status"
                className="mb-4 flex items-start gap-2 rounded-md border border-warning-200 bg-warning-50 px-4 py-3 text-base text-warning-700"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                {docsMissing} {docsMissing === 1 ? "document" : "documents"} missing. Every document is needed to submit.
              </p>
            )}
            <ul className="divide-y divide-line rounded-lg border border-line">
              {docs.map((d) => (
                <DocRow
                  key={d.code}
                  code={d.code}
                  label={d.label}
                  accepted={d.accepted}
                  file={files[d.code]}
                  locked={uploaded.has(d.code)}
                  onPick={(f) => pickFile(d.code, f)}
                  onClear={() =>
                    setFiles((m) => {
                      const n = { ...m };
                      delete n[d.code];
                      return n;
                    })
                  }
                />
              ))}
            </ul>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <Summary
              title="Centre"
              onEdit={() => setStep(1)}
              rows={[
                ["Type", data.licenseType ? LICENCE_TYPE_LABEL[data.licenseType] : "—"],
                ["Name", data.centerName],
                ["Region", region ? `Region ${region.number} · ${region.name}` : "—"],
                ["Town or village", data.city],
                ["Address", data.addressLine1],
              ]}
            />
            <Summary
              title="Children and hours"
              onEdit={() => setStep(2)}
              rows={[
                ["Number of children", data.proposedCapacity],
                ["Age groups", data.ages.join(", ")],
                ["Days open", data.daysOfOperation],
                ["Hours open", data.hoursOfOperation],
              ]}
            />
            <Summary
              title="Operator and contact"
              onEdit={() => setStep(3)}
              rows={[
                ["Operator", OPERATOR_TYPES.find((o) => o.value === data.ownershipType)?.label ?? "—"],
                ["Phone", data.contactPhone],
                ["Email", data.contactEmail],
              ]}
            />
            <Summary
              title="Documents"
              onEdit={() => setStep(4)}
              rows={docs.map((d) => [d.label, files[d.code]?.fileName ?? "Not added"])}
            />
            {!docsReady && (
              <p className="flex items-start gap-2 rounded-md border border-warning-200 bg-warning-50 px-4 py-3 text-base text-warning-700">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                Add every document to submit. You can save a draft and add them later.
              </p>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-col-reverse gap-3 rounded-b-xl border-t border-line bg-ink-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Button variant="secondary" onClick={back} disabled={step === 0 || busy !== null} className="w-full sm:w-auto">
          <ChevronLeft aria-hidden="true" />
          Back
        </Button>
        <div className="flex w-full flex-col-reverse gap-3 sm:w-auto sm:flex-row sm:items-center">
          {step < DOCUMENTS_STEP ? (
            <SaveDraftButton
              onSave={() => void draft.saveNow(step, { data, files })}
              status={draft.status}
              savedAt={draft.savedAt}
              disabled={!draft.ready || busy !== null}
            />
          ) : (
            <Button
              variant="secondary"
              onClick={() => finish("draft")}
              loading={busy === "draft"}
              disabled={!draft.ready || busy !== null}
              className="w-full sm:w-auto"
            >
              <Save aria-hidden="true" />
              Save draft
            </Button>
          )}
          {step < STEPS.length - 1 ? (
            <Button onClick={next} disabled={!draft.ready} className="w-full sm:w-auto">
              Continue
              <ChevronRight aria-hidden="true" />
            </Button>
          ) : (
            <Button
              onClick={() => finish("submit")}
              loading={busy === "submit"}
              disabled={!docsReady || busy !== null}
              className="w-full sm:w-auto"
            >
              <Send aria-hidden="true" />
              Submit application
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function Tile({
  selected,
  onClick,
  icon,
  label,
  large,
  tip,
}: {
  selected: boolean;
  onClick: () => void;
  icon?: React.ReactNode;
  label: string;
  large?: boolean;
  /** Optional explanation, shown from an "i" button beside the tile (not inside it). */
  tip?: string;
}) {
  const tile = (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 rounded-lg border bg-surface px-4 text-left text-base font-semibold text-foreground shadow-xs transition-[border-color,background-color] duration-150",
        large ? "min-h-[4.5rem] text-lg" : "min-h-[3.25rem]",
        selected ? "border-primary bg-brand-50 ring-1 ring-primary" : "border-line-strong hover:border-ink-400",
        tip && "w-full pr-11"
      )}
    >
      {icon && (
        <span
          aria-hidden="true"
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-md",
            selected ? "bg-surface text-brand-700" : "bg-brand-50 text-brand-700"
          )}
        >
          {icon}
        </span>
      )}
      <span className="min-w-0 flex-1">{label}</span>
      {selected && !tip && <Check className="h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />}
    </button>
  );
  if (!tip) return tile;
  return (
    <div className="relative">
      {tile}
      <InfoTip label={`About ${label.toLowerCase()}`} align="end" className="absolute right-2 top-1/2 -translate-y-1/2">
        {tip}
      </InfoTip>
    </div>
  );
}

function DocRow({
  code,
  label,
  accepted,
  file,
  locked,
  onPick,
  onClear,
}: {
  code: string;
  label: string;
  accepted: string;
  file?: ChosenFile;
  locked: boolean;
  onPick: (f: File) => void;
  onClear: () => void;
}) {
  const inputId = `doc-${code}`;
  return (
    <li className="flex flex-wrap items-center gap-3 px-4 py-4">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span
          aria-hidden="true"
          className={cn(
            "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full",
            file ? "bg-primary text-primary-fg" : "bg-ink-100 text-muted"
          )}
        >
          {file ? <Check className="h-4 w-4" strokeWidth={2.5} /> : <FileText className="h-4 w-4" />}
        </span>
        <div className="min-w-0">
          <p className="text-base font-medium text-foreground">
            <TipLabel text={label} after={<RequiredMark />} tip={<AcceptedTip name={label} accepted={accepted} className="-my-1 ml-0.5" />} />
          </p>
          {file && <p className="truncate font-mono text-sm text-ink-700">{file.fileName}</p>}
        </div>
      </div>
      {file ? (
        <div className="ml-auto flex items-center gap-2">
          <ViewDocumentButton name={`${label}: ${file.fileName}`} size="md" />
          {!locked && (
            <Button variant="ghost" onClick={onClear} className="text-brand-700" aria-label={`Remove ${label}`}>
              <X aria-hidden="true" />
              Remove
            </Button>
          )}
        </div>
      ) : (
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
        <DemoUploadButton field={code} label={label} onFile={onPick} />
        <label
          htmlFor={inputId}
          className="btn-outline w-full cursor-pointer focus-within:ring-2 focus-within:ring-[rgb(var(--ring))] sm:w-auto"
        >
          <Paperclip className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
          Add file
          <span className="sr-only">: {label}</span>
          <input
            id={inputId}
            type="file"
            className="sr-only"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onPick(f);
              e.target.value = "";
            }}
          />
        </label>
        </div>
      )}
    </li>
  );
}

function Summary({ title, rows, onEdit }: { title: string; rows: [string, string][]; onEdit: () => void }) {
  return (
    <section className="rounded-lg border border-line">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2">
        <h3 className="text-base font-semibold text-foreground">{title}</h3>
        <Button variant="ghost" size="sm" onClick={onEdit} className="min-h-[3rem] text-brand-700">
          Change<span className="sr-only"> {title}</span>
        </Button>
      </div>
      <dl className="divide-y divide-line">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] sm:gap-4">
            <dt className="text-base text-muted">{k}</dt>
            <dd className="break-words text-base font-medium text-foreground">
              {v || <span className="font-normal text-muted">Not given</span>}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
