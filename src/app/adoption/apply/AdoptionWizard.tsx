"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  HeartHandshake,
  House,
  ListChecks,
  Paperclip,
  Plus,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { ViewDocumentButton } from "@/components/ui/ViewDocumentButton";
import { DemoFillAllButton, DemoUploadButton } from "@/components/ui/DemoUploadButton";
import { DemoSampleDataButton } from "@/components/ui/DemoSampleDataButton";
import { Button } from "@/components/ui/button";
import { Field, RequiredLegend, RequiredMark } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { InfoTip } from "@/components/ui/InfoTip";
import { MEDICAL_FITNESS_ACCEPTED, MEDICAL_FITNESS_LABEL } from "@/lib/documents";
import { StageTracker } from "@/components/ui/stage-tracker";
import {
  DECLARATION_A,
  DECLARATION_B,
  MARITAL_STATUSES,
  MAX_CHILDREN,
  SEX_OPTIONS,
  type AdoptionType,
} from "@/lib/adoption-statuses";
import {
  emptyKeys,
  sampleAdoptionApplicants,
  sampleAdoptionChildren,
  sampleBirthParents,
  sampleMedical,
  SAMPLE_ADOPTION_CARE,
  SAMPLE_ADOPTION_REFERENCES,
} from "@/lib/demo-samples";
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
  { id: "applicants", label: "Applicants" },
  { id: "references", label: "References" },
  { id: "children", label: "Children" },
  { id: "parents", label: "Birth parents" },
  { id: "medicals", label: "Medicals" },
  { id: "review", label: "Declaration" },
];

const HEADINGS = [
  "Adoption or foster care?",
  "About you",
  "Two references",
  "The child or children",
  "Birth parents",
  "Medical certificates",
  "Check and declare",
];

interface Person {
  firstName: string;
  surname: string;
  sex: string;
  dateOfBirth: string;
  occupation: string;
  address: string;
  country: string;
  address2: string;
  country2: string;
  telephone: string;
  email: string;
  countryOfBirth: string;
  nationality: string;
  ethnicOrigin: string;
  religion: string;
  relationshipToChild: string;
}
interface Ref {
  name: string;
  profession: string;
  address: string;
  localContact: string;
  overseasContact: string;
  email: string;
}
interface Kid {
  firstName: string;
  surname: string;
  gender: string;
  dateOfBirth: string;
  countryOfBirth: string;
}
interface BirthParent {
  firstName: string;
  middleName: string;
  surname: string;
  dateOfBirth: string;
  countryOfBirth: string;
  relationshipToApplicant: string;
  lastKnownAddress: string;
  deceased: boolean;
  dateOfDeath: string;
  causeOfDeath: string;
}
interface Medical {
  fileName: string;
  doctorName: string;
  examinedOn: string;
}

const emptyPerson = (): Person => ({
  firstName: "",
  surname: "",
  sex: "",
  dateOfBirth: "",
  occupation: "",
  address: "",
  country: "Guyana",
  address2: "",
  country2: "",
  telephone: "",
  email: "",
  countryOfBirth: "Guyana",
  nationality: "Guyanese",
  ethnicOrigin: "",
  religion: "",
  relationshipToChild: "",
});
const emptyRef = (): Ref => ({ name: "", profession: "", address: "", localContact: "", overseasContact: "", email: "" });
const emptyKid = (): Kid => ({ firstName: "", surname: "", gender: "", dateOfBirth: "", countryOfBirth: "" });
const emptyParent = (): BirthParent => ({
  firstName: "",
  middleName: "",
  surname: "",
  dateOfBirth: "",
  countryOfBirth: "",
  relationshipToApplicant: "",
  lastKnownAddress: "",
  deceased: false,
  dateOfDeath: "",
  causeOfDeath: "",
});

interface Data {
  type: AdoptionType | "";
  regionId: string;
  maritalStatus: string;
  applicants: Person[];
  references: [Ref, Ref];
  children: Kid[];
  childCurrentCaregiver: string;
  caregiverRelationship: string;
  childCurrentAddress: string;
  reasonForApplication: string;
  mother: BirthParent;
  father: BirthParent;
  /** keyed "APPLICANT", "SPOUSE", "CHILD-1".. */
  medicals: Record<string, Medical>;
  declNoPayment: boolean;
  declTrue: boolean;
}

const todayIso = () => new Date().toISOString().slice(0, 10);
const isEmail = (v: string) => /^\S+@\S+\.\S+$/.test(v.trim());
const pastDate = (v: string) => !!v && !Number.isNaN(Date.parse(v)) && new Date(v).getTime() <= Date.now();

type Err = { field?: string; message: string } | undefined;

const blankData = (initialType?: AdoptionType): Data => ({
  type: initialType ?? "",
  regionId: "",
  maritalStatus: "",
  applicants: [emptyPerson()],
  references: [emptyRef(), emptyRef()],
  children: [emptyKid()],
  childCurrentCaregiver: "",
  caregiverRelationship: "",
  childCurrentAddress: "",
  reasonForApplication: "",
  mother: emptyParent(),
  father: emptyParent(),
  medicals: {},
  declNoPayment: false,
  declTrue: false,
});

/** Merge a field object from a saved draft over its blank shape, keeping only known keys of the right type. */
function mergeShape<T extends object>(blank: T, saved: unknown): T {
  if (!isPlainObject(saved)) return blank;
  const out = { ...blank } as Record<string, unknown>;
  for (const [k, v] of Object.entries(blank)) {
    if (typeof saved[k] === typeof v) out[k] = saved[k];
  }
  return out as T;
}

/** Rebuild wizard answers from a saved draft, or null if it is unusable. The declarations always start unticked. */
function reviveData(raw: unknown, initialType?: AdoptionType): Data | null {
  if (!isPlainObject(raw)) return null;
  const b = blankData(initialType);
  const str = (k: keyof Data) => (typeof raw[k] === "string" ? (raw[k] as string) : (b[k] as string));
  const list = <T extends object>(v: unknown, blank: () => T, max: number) =>
    Array.isArray(v) ? v.slice(0, max).map((x) => mergeShape(blank(), x)) : [];
  const applicants = list(raw.applicants, emptyPerson, 2);
  const refs = list(raw.references, emptyRef, 2);
  const children = list(raw.children, emptyKid, MAX_CHILDREN);
  const medicals: Record<string, Medical> = {};
  if (isPlainObject(raw.medicals)) {
    for (const [k, v] of Object.entries(raw.medicals)) {
      if (/^(APPLICANT|SPOUSE|CHILD-\d{1,2})$/.test(k)) medicals[k] = mergeShape({ fileName: "", doctorName: "", examinedOn: "" }, v);
    }
  }
  const type = raw.type === "ADOPTION" || raw.type === "FOSTER" ? raw.type : "";
  return {
    ...b,
    type: initialType ?? type,
    regionId: str("regionId"),
    maritalStatus: str("maritalStatus"),
    applicants: applicants.length ? applicants : b.applicants,
    references: [refs[0] ?? emptyRef(), refs[1] ?? emptyRef()],
    children: children.length ? children : b.children,
    childCurrentCaregiver: str("childCurrentCaregiver"),
    caregiverRelationship: str("caregiverRelationship"),
    childCurrentAddress: str("childCurrentAddress"),
    reasonForApplication: str("reasonForApplication"),
    mother: mergeShape(emptyParent(), raw.mother),
    father: mergeShape(emptyParent(), raw.father),
    medicals,
    declNoPayment: false,
    declTrue: false,
  };
}

/** What goes into the saved draft: the declarations are never stored ticked. */
const draftData = (d: Data): Data => ({ ...d, declNoPayment: false, declTrue: false });

export function AdoptionWizard({
  regions,
  initialType,
}: {
  regions: WizardRegion[];
  initialType?: AdoptionType;
}) {
  const [step, setStep] = useState(0);
  const [err, setErr] = useState<Err>();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ reference: string } | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  const [data, setData] = useState<Data>(() => blankData(initialType));

  // Saved draft on the server, private to this user: survives Back, refresh and sign-out.
  const draft = useWizardDraft<Data>({
    kind: "ADOPTION",
    onRestore: (savedStep, raw) => {
      const revived = reviveData(raw, initialType);
      if (!revived) return false;
      setData(revived);
      setStep(savedStep);
      return true;
    },
  });
  // Once a draft exists, edits are saved quietly in the background.
  const { autosave, hasDraft } = draft;
  useEffect(() => {
    if (hasDraft && !done) autosave(step, draftData(data), 1500);
  }, [data, step, hasDraft, done, autosave]);

  async function startAgain() {
    setData(blankData(initialType));
    setErr(undefined);
    setStep(0);
    // Reset first, so the form is blank the moment the dialog closes; then delete the saved copy.
    await draft.discard();
  }

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
    window.scrollTo({ top: 0 });
  }, [step]);

  const foster = data.type === "FOSTER";
  const joint = data.applicants.length === 2;
  const namedKids = data.children.filter((k) => k.firstName.trim() || k.surname.trim());
  const kidsForMedicals = foster ? namedKids : data.children;
  const medicalSlots: { key: string; label: string; required: boolean }[] = [
    { key: "APPLICANT", label: joint ? `Applicant 1${data.applicants[0].firstName ? `: ${data.applicants[0].firstName}` : ""}` : "Applicant", required: true },
    ...(joint ? [{ key: "SPOUSE", label: `Applicant 2${data.applicants[1].firstName ? `: ${data.applicants[1].firstName}` : ""}`, required: true }] : []),
    ...kidsForMedicals.map((k, i) => ({ key: `CHILD-${i + 1}`, label: `Child ${i + 1}${k.firstName ? `: ${k.firstName}` : ""}`, required: !foster })),
  ];

  function set<K extends keyof Data>(k: K, v: Data[K]) {
    setData((d) => ({ ...d, [k]: v }));
  }
  function setPerson(i: number, k: keyof Person, v: string) {
    setData((d) => ({ ...d, applicants: d.applicants.map((p, j) => (j === i ? { ...p, [k]: v } : p)) }));
  }
  function setRef(i: 0 | 1, k: keyof Ref, v: string) {
    setData((d) => {
      const r = [...d.references] as [Ref, Ref];
      r[i] = { ...r[i], [k]: v };
      return { ...d, references: r };
    });
  }
  function setKid(i: number, k: keyof Kid, v: string) {
    setData((d) => ({ ...d, children: d.children.map((p, j) => (j === i ? { ...p, [k]: v } : p)) }));
  }
  function setParent(which: "mother" | "father", k: keyof BirthParent, v: string | boolean) {
    setData((d) => ({ ...d, [which]: { ...d[which], [k]: v } }));
  }
  function setMedical(key: string, k: keyof Medical, v: string) {
    setData((d) => ({
      ...d,
      medicals: { ...d.medicals, [key]: { ...(d.medicals[key] ?? { fileName: "", doctorName: "", examinedOn: "" }), [k]: v } },
    }));
  }

  // Demo: only the file name is recorded; the file itself is not uploaded.
  function pickMedicalFile(key: string, f: File) {
    setMedical(key, "fileName", f.name);
  }

  /**
   * Demo helper: puts sample answers into the empty fields of the current step through the
   * same setters typing uses. Returns the first filled field's id, or null if none was empty.
   * On the first step: adoption (unless a type is already chosen), Region 4 (the sample address is in
   * Kitty, and the demo officer covers Region 4) and Married (the sample is a couple). The declarations
   * are left for the user.
   */
  function fillSample(): string | null {
    const filled: string[] = [];
    if (step === 0) {
      if (!data.type) {
        set("type", "ADOPTION");
        filled.push("w-type");
      }
      if (!data.regionId) {
        set("regionId", "R4");
        filled.push("w-region");
      }
      if (!data.maritalStatus) {
        set("maritalStatus", "MARRIED");
        filled.push("w-marital");
      }
    }
    if (step === 1) {
      const samples = sampleAdoptionApplicants();
      data.applicants.forEach((p, a) => {
        for (const k of emptyKeys(p, samples[a] as Partial<Person>)) {
          setPerson(a, k, (samples[a] as Record<string, string>)[k]);
          filled.push(`a${a}-${k}`);
        }
      });
    }
    if (step === 2) {
      ([0, 1] as const).forEach((r) => {
        const sample: Partial<Ref> = SAMPLE_ADOPTION_REFERENCES[r];
        for (const k of emptyKeys(data.references[r], sample)) {
          setRef(r, k, sample[k] as string);
          filled.push(`r${r}-${k}`);
        }
      });
    }
    if (step === 3 && !foster) {
      const samples = sampleAdoptionChildren();
      data.children.forEach((c, k) => {
        const sample: Partial<Kid> = samples[k % samples.length];
        for (const f of emptyKeys(c, sample)) {
          setKid(k, f, sample[f] as string);
          filled.push(`c${k}-${f}`);
        }
      });
      const careIds: Record<keyof typeof SAMPLE_ADOPTION_CARE, string> = {
        childCurrentCaregiver: "w-caregiver",
        caregiverRelationship: "w-carerel",
        childCurrentAddress: "w-childaddr",
        reasonForApplication: "w-reason",
      };
      for (const k of emptyKeys(data, SAMPLE_ADOPTION_CARE as Partial<Data>)) {
        const key = k as keyof typeof SAMPLE_ADOPTION_CARE;
        set(key, SAMPLE_ADOPTION_CARE[key]);
        filled.push(careIds[key]);
      }
    }
    if (step === 4) {
      const samples = sampleBirthParents();
      const ids: Partial<Record<keyof BirthParent, string>> = {
        firstName: "first",
        middleName: "middle",
        surname: "surname",
        dateOfBirth: "dob",
        relationshipToApplicant: "rel",
        lastKnownAddress: "addr",
      };
      for (const which of ["mother", "father"] as const) {
        const sample: Partial<BirthParent> = samples[which];
        for (const k of emptyKeys(data[which], sample)) {
          setParent(which, k, sample[k] as string);
          filled.push(`${which}-${ids[k]}`);
        }
      }
    }
    if (step === 5) {
      // Required certificates only: starting an optional one would make its file required.
      const sample = sampleMedical();
      for (const s of medicalSlots.filter((x) => x.required)) {
        const m = data.medicals[s.key];
        if (!m?.doctorName.trim()) {
          setMedical(s.key, "doctorName", sample.doctorName);
          filled.push(`m-${s.key}-doctor`);
        }
        if (!m?.examinedOn) {
          setMedical(s.key, "examinedOn", sample.examinedOn);
          filled.push(`m-${s.key}-date`);
        }
      }
    }
    if (!filled.length) return null;
    setErr(undefined);
    return filled[0];
  }

  function validate(i: number): Err {
    if (i === 0) {
      if (!data.type) return { field: "w-type", message: "Choose adoption or foster care." };
      if (!data.regionId) return { field: "w-region", message: "Choose your region." };
      if (!data.maritalStatus) return { field: "w-marital", message: "Choose your marital status." };
    }
    if (i === 1) {
      for (let a = 0; a < data.applicants.length; a++) {
        const p = data.applicants[a];
        const id = (f: string) => `a${a}-${f}`;
        const who = data.applicants.length === 2 ? ` for applicant ${a + 1}` : "";
        if (!p.firstName.trim()) return { field: id("firstName"), message: `Enter the first name${who}.` };
        if (!p.surname.trim()) return { field: id("surname"), message: `Enter the surname${who}.` };
        if (!p.sex) return { field: id("sex"), message: `Choose sex${who}.` };
        if (!pastDate(p.dateOfBirth)) return { field: id("dateOfBirth"), message: `Enter the date of birth${who}.` };
        if (!p.occupation.trim()) return { field: id("occupation"), message: `Enter the occupation${who}.` };
        if (!p.address.trim()) return { field: id("address"), message: `Enter the address${who}.` };
        if (!p.country.trim()) return { field: id("country"), message: `Enter the country${who}.` };
        if (!p.telephone.trim()) return { field: id("telephone"), message: `Enter a telephone number${who}.` };
        if (p.email && !isEmail(p.email)) return { field: id("email"), message: `Check the email address${who}.` };
        if (!p.countryOfBirth.trim()) return { field: id("countryOfBirth"), message: `Enter the country of birth${who}.` };
        if (!p.nationality.trim()) return { field: id("nationality"), message: `Enter the nationality${who}.` };
      }
    }
    if (i === 2) {
      for (const r of [0, 1] as const) {
        const x = data.references[r];
        const id = (f: string) => `r${r}-${f}`;
        const who = ` for reference ${r + 1}`;
        if (!x.name.trim()) return { field: id("name"), message: `Enter the name${who}.` };
        if (!x.profession.trim()) return { field: id("profession"), message: `Enter the profession${who}.` };
        if (!x.address.trim()) return { field: id("address"), message: `Enter the address${who}.` };
        if (!x.localContact.trim()) return { field: id("localContact"), message: `Enter a contact number${who}.` };
        if (x.email && !isEmail(x.email)) return { field: id("email"), message: `Check the email address${who}.` };
      }
    }
    if (i === 3) {
      for (let k = 0; k < data.children.length; k++) {
        const c = data.children[k];
        const blank = !c.firstName.trim() && !c.surname.trim() && !c.dateOfBirth && !c.gender;
        if (foster && blank) continue;
        const id = (f: string) => `c${k}-${f}`;
        const who = ` for child ${k + 1}`;
        if (!c.firstName.trim()) return { field: id("firstName"), message: `Enter the first name${who}.` };
        if (!c.surname.trim()) return { field: id("surname"), message: `Enter the surname${who}.` };
        if (!c.gender) return { field: id("gender"), message: `Choose the gender${who}.` };
        if (!pastDate(c.dateOfBirth)) return { field: id("dateOfBirth"), message: `Enter the date of birth${who}.` };
      }
      if (!foster && !data.reasonForApplication.trim()) return { field: "w-reason", message: "Enter the reason for adoption." };
    }
    if (i === 5) {
      for (const s of medicalSlots) {
        const m = data.medicals[s.key];
        const any = m && (m.fileName || m.doctorName || m.examinedOn);
        if (!s.required && !any) continue;
        if (!m?.fileName) return { field: `m-${s.key}-file`, message: `Add the medical certificate for ${s.label.split(":")[0].toLowerCase()}.` };
        if (!m.doctorName.trim()) return { field: `m-${s.key}-doctor`, message: `Enter the doctor's name for ${s.label.split(":")[0].toLowerCase()}.` };
        if (!pastDate(m.examinedOn)) return { field: `m-${s.key}-date`, message: `Enter the examination date for ${s.label.split(":")[0].toLowerCase()}.` };
      }
    }
    if (i === 6) {
      if (!data.declNoPayment || !data.declTrue) return { field: "w-decl", message: "Tick both declarations to submit." };
    }
    return undefined;
  }

  function next() {
    const e = validate(step);
    setErr(e);
    if (e) {
      if (e.field) document.getElementById(e.field)?.focus();
      return;
    }
    const to = Math.min(step + 1, STEPS.length - 1);
    draft.autosave(to, draftData(data));
    setStep(to);
  }
  function back() {
    setErr(undefined);
    setStep((s) => Math.max(0, s - 1));
  }

  const fe = (id: string) => (err?.field === id ? err.message : undefined);
  const inv = (id: string) => (err?.field === id ? { "aria-invalid": true as const, "aria-describedby": `${id}-error` } : {});

  async function submit() {
    for (let i = 0; i < STEPS.length; i++) {
      const e = validate(i);
      if (e) {
        setErr(e);
        setStep(i);
        return;
      }
    }
    setBusy(true);
    setErr(undefined);
    const trim = <T extends object>(o: T) =>
      Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === "string" ? v.trim() : v])) as T;
    const parentPayload = (p: BirthParent) => {
      const t = trim(p);
      const any = Object.entries(t).some(([k, v]) => k !== "deceased" && typeof v === "string" && v) || t.deceased;
      if (!any) return undefined;
      return {
        ...t,
        dateOfBirth: t.dateOfBirth || undefined,
        dateOfDeath: t.deceased ? t.dateOfDeath || undefined : undefined,
        causeOfDeath: t.deceased ? t.causeOfDeath : undefined,
      };
    };
    const kids = foster ? namedKids : data.children;
    const body = {
      type: data.type,
      regionId: data.regionId,
      maritalStatus: data.maritalStatus,
      applicants: data.applicants.map(trim),
      references: data.references.map(trim),
      children: kids.map(trim),
      childCurrentCaregiver: data.childCurrentCaregiver.trim(),
      caregiverRelationship: data.caregiverRelationship.trim(),
      childCurrentAddress: data.childCurrentAddress.trim(),
      reasonForApplication: data.reasonForApplication.trim(),
      mother: kids.length ? parentPayload(data.mother) : undefined,
      father: kids.length ? parentPayload(data.father) : undefined,
      medicals: medicalSlots
        .filter((s) => data.medicals[s.key]?.fileName)
        .map((s) => {
          const m = data.medicals[s.key];
          const child = s.key.startsWith("CHILD-");
          return {
            subject: child ? "CHILD" : s.key,
            childPosition: child ? Number(s.key.split("-")[1]) : undefined,
            doctorName: m.doctorName.trim(),
            examinedOn: m.examinedOn,
            fileName: m.fileName,
          };
        }),
      declarationNoPayment: data.declNoPayment,
      declarationTrue: data.declTrue,
    };
    try {
      const res = await fetch("/api/adoption/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr({ message: json.error ?? "We could not send your application. Try again." });
        setBusy(false);
        return;
      }
      await draft.clear();
      setDone({ reference: json.reference });
    } catch {
      setErr({ message: "We could not send your application. Check your connection and try again." });
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="card flex flex-col items-center px-5 py-10 text-center sm:px-8">
        <span aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-full bg-success-50 text-success-700">
          <CheckCircle2 className="h-8 w-8" />
        </span>
        <h2 className="mt-4 text-2xl font-semibold text-foreground" role="status">Application sent</h2>
        <p className="mt-2 text-lg text-muted">Your case number</p>
        <p className="mt-1 font-mono text-2xl font-semibold text-foreground">{done.reference}</p>
        <Link href="/adoption/track" className="btn-primary mt-8 w-full sm:w-auto">
          <ListChecks className="h-5 w-5" aria-hidden="true" />
          Track my application
        </Link>
      </div>
    );
  }

  const region = regions.find((r) => r.id === data.regionId);

  return (
    <div className="card">
      {draft.restoredFrom && <DraftRestoredBanner from={draft.restoredFrom} onStartAgain={startAgain} />}
      <div className="border-b border-line px-5 py-5 sm:px-6">
        <StageTracker stages={STEPS} currentIndex={step} />
      </div>

      <div className="p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 ref={headingRef} tabIndex={-1} className="text-xl font-semibold text-foreground outline-none">
            {HEADINGS[step]}
          </h2>
          {/* Demo helper: see DEMO_HELPERS in src/lib/demo.ts. */}
          {step <= 5 && !(step === 3 && foster) && <DemoSampleDataButton onFill={fillSample} />}
        </div>
        {step !== 4 && !(step === 3 && foster) && <RequiredLegend className="-mt-3 mb-5" />}

        {err && !err.field && (
          <div role="alert" className="mb-5 flex items-start gap-3 rounded-md border border-danger-200 bg-danger-50 px-4 py-3 text-base text-danger-700">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            {err.message}
          </div>
        )}

        {step === 0 && (
          <div className="space-y-6">
            <fieldset>
              <legend id="w-type" tabIndex={-1} className="mb-2 text-base font-medium text-foreground outline-none">Type<RequiredMark /></legend>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Tile large selected={data.type === "ADOPTION"} onClick={() => set("type", "ADOPTION")} icon={<HeartHandshake className="h-6 w-6" />} label="Adoption" />
                <Tile large selected={data.type === "FOSTER"} onClick={() => set("type", "FOSTER")} icon={<House className="h-6 w-6" />} label="Foster care" />
              </div>
              <FieldError id="w-type" error={fe("w-type")} />
              <p className="mt-2 text-sm text-muted">
                Not sure which?{" "}
                <Link
                  href="/adoption#compare-heading"
                  target="_blank"
                  rel="noopener"
                  className="font-medium text-brand-700 underline underline-offset-4 hover:no-underline"
                >
                  See the difference<span className="sr-only"> (opens in a new tab)</span>
                </Link>
              </p>
            </fieldset>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Field label="Region" htmlFor="w-region" required error={fe("w-region")}>
                <select id="w-region" className="input" value={data.regionId} onChange={(e) => set("regionId", e.target.value)} {...inv("w-region")}>
                  <option value="">Choose</option>
                  {regions.map((r) => (
                    <option key={r.id} value={r.id}>Region {r.number} · {r.name}</option>
                  ))}
                </select>
              </Field>
              <Field label="Marital status" htmlFor="w-marital" required error={fe("w-marital")}>
                <select id="w-marital" className="input" value={data.maritalStatus} onChange={(e) => set("maritalStatus", e.target.value)} {...inv("w-marital")}>
                  <option value="">Choose</option>
                  {MARITAL_STATUSES.map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </Field>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-8">
            {data.applicants.map((p, a) => {
              const id = (f: string) => `a${a}-${f}`;
              const text = (f: keyof Person, label: string, extra?: { optional?: boolean; type?: string; placeholder?: string; className?: string; autoComplete?: string }) => (
                <Field label={label} htmlFor={id(f)} error={fe(id(f))} optional={extra?.optional} required={!extra?.optional} className={extra?.className}>
                  <Input
                    id={id(f)}
                    type={extra?.type ?? "text"}
                    value={p[f]}
                    placeholder={extra?.placeholder}
                    autoComplete={a === 0 ? extra?.autoComplete : "off"}
                    max={extra?.type === "date" ? todayIso() : undefined}
                    onChange={(e) => setPerson(a, f, e.target.value)}
                    {...inv(id(f))}
                  />
                </Field>
              );
              return (
                <section key={a} aria-labelledby={`ap-${a}`}>
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <h3 id={`ap-${a}`} className="text-lg font-semibold text-foreground">
                      {joint ? `Applicant ${a + 1}` : "Applicant"}
                    </h3>
                    {a === 1 && (
                      <Button variant="ghost" className="text-brand-700" onClick={() => set("applicants", [data.applicants[0]])}>
                        <Trash2 aria-hidden="true" />
                        Remove
                      </Button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    {text("firstName", "First name", { autoComplete: "given-name" })}
                    {text("surname", "Surname", { autoComplete: "family-name" })}
                    <Field label="Sex" htmlFor={id("sex")} required error={fe(id("sex"))}>
                      <select id={id("sex")} className="input" value={p.sex} onChange={(e) => setPerson(a, "sex", e.target.value)} {...inv(id("sex"))}>
                        <option value="">Choose</option>
                        {SEX_OPTIONS.map((s) => (
                          <option key={s.value} value={s.value}>{s.label}</option>
                        ))}
                      </select>
                    </Field>
                    {text("dateOfBirth", "Date of birth", { type: "date" })}
                    {text("occupation", "Occupation", { className: "md:col-span-2" })}
                    {text("address", "Address", { className: "md:col-span-2", autoComplete: "street-address" })}
                    {text("country", "Country")}
                    {text("telephone", "Telephone", { type: "tel", placeholder: "+592", autoComplete: "tel" })}
                    {text("email", "Email", { optional: true, type: "email", autoComplete: "email" })}
                    {text("countryOfBirth", "Country of birth")}
                    {text("nationality", "Nationality")}
                    {text("ethnicOrigin", "Ethnic origin", { optional: true })}
                    {text("religion", "Religion", { optional: true })}
                    {text("relationshipToChild", "Relationship to the child", { optional: true })}
                    {text("address2", "Second address", { optional: true, className: "md:col-span-2" })}
                    {p.address2.trim() && text("country2", "Country of second address", { optional: true })}
                  </div>
                </section>
              );
            })}
            {!joint && (
              <Button variant="secondary" className="w-full sm:w-auto" onClick={() => set("applicants", [data.applicants[0], emptyPerson()])}>
                <Plus aria-hidden="true" />
                Add a second applicant
              </Button>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-8">
            <p className="-mt-2 flex items-center gap-1 text-base text-muted">
              Not related to you
              <InfoTip label="About references">Two responsible people, not related to the applicants, who can vouch for your character.</InfoTip>
            </p>
            {([0, 1] as const).map((r) => {
              const x = data.references[r];
              const id = (f: string) => `r${r}-${f}`;
              const text = (f: keyof Ref, label: string, extra?: { optional?: boolean; type?: string; className?: string; placeholder?: string }) => (
                <Field label={label} htmlFor={id(f)} error={fe(id(f))} optional={extra?.optional} required={!extra?.optional} className={extra?.className}>
                  <Input id={id(f)} type={extra?.type ?? "text"} value={x[f]} placeholder={extra?.placeholder} onChange={(e) => setRef(r, f, e.target.value)} {...inv(id(f))} />
                </Field>
              );
              return (
                <section key={r} aria-labelledby={`ref-${r}`}>
                  <h3 id={`ref-${r}`} className="mb-4 text-lg font-semibold text-foreground">Reference {r + 1}</h3>
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    {text("name", "Name")}
                    {text("profession", "Profession")}
                    {text("address", "Address", { className: "md:col-span-2" })}
                    {text("localContact", "Local telephone", { type: "tel", placeholder: "+592" })}
                    {text("overseasContact", "Overseas telephone", { optional: true, type: "tel" })}
                    {text("email", "Email", { optional: true, type: "email" })}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-8">
            <p className="-mt-2 flex items-center gap-1 text-base text-muted">
              {foster ? "Optional" : "As on the birth certificate"}
              <InfoTip label="About the children">
                {foster
                  ? "If you already know the child you wish to foster, add their details. Otherwise leave this blank."
                  : "Up to four children on one application. Use the names and dates exactly as on each child's birth certificate."}
              </InfoTip>
            </p>
            {data.children.map((c, k) => {
              const id = (f: string) => `c${k}-${f}`;
              return (
                <section key={k} aria-labelledby={`child-${k}`}>
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <h3 id={`child-${k}`} className="text-lg font-semibold text-foreground">Child {k + 1}</h3>
                    {(data.children.length > 1 || foster) && (
                      <Button
                        variant="ghost"
                        className="text-brand-700"
                        onClick={() => set("children", data.children.filter((_, j) => j !== k))}
                      >
                        <Trash2 aria-hidden="true" />
                        Remove
                      </Button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <Field label="First name" htmlFor={id("firstName")} required={!foster} error={fe(id("firstName"))}>
                      <Input id={id("firstName")} autoComplete="off" value={c.firstName} onChange={(e) => setKid(k, "firstName", e.target.value)} {...inv(id("firstName"))} />
                    </Field>
                    <Field label="Surname" htmlFor={id("surname")} required={!foster} error={fe(id("surname"))}>
                      <Input id={id("surname")} autoComplete="off" value={c.surname} onChange={(e) => setKid(k, "surname", e.target.value)} {...inv(id("surname"))} />
                    </Field>
                    <Field label="Gender" htmlFor={id("gender")} required={!foster} error={fe(id("gender"))}>
                      <select id={id("gender")} className="input" value={c.gender} onChange={(e) => setKid(k, "gender", e.target.value)} {...inv(id("gender"))}>
                        <option value="">Choose</option>
                        {SEX_OPTIONS.map((s) => (
                          <option key={s.value} value={s.value}>{s.label}</option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Date of birth" htmlFor={id("dateOfBirth")} required={!foster} error={fe(id("dateOfBirth"))}>
                      <Input id={id("dateOfBirth")} type="date" max={todayIso()} value={c.dateOfBirth} onChange={(e) => setKid(k, "dateOfBirth", e.target.value)} {...inv(id("dateOfBirth"))} />
                    </Field>
                    <Field label="Country of birth, if not Guyana" htmlFor={id("countryOfBirth")} optional className="md:col-span-2">
                      <Input id={id("countryOfBirth")} value={c.countryOfBirth} onChange={(e) => setKid(k, "countryOfBirth", e.target.value)} />
                    </Field>
                  </div>
                </section>
              );
            })}
            {data.children.length < MAX_CHILDREN && (
              <Button variant="secondary" className="w-full sm:w-auto" onClick={() => set("children", [...data.children, emptyKid()])}>
                <Plus aria-hidden="true" />
                Add a child
              </Button>
            )}
            <section aria-labelledby="care-h">
              <h3 id="care-h" className="mb-4 text-lg font-semibold text-foreground">Current care</h3>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <Field label="Current caregiver" htmlFor="w-caregiver" optional>
                  <Input id="w-caregiver" value={data.childCurrentCaregiver} onChange={(e) => set("childCurrentCaregiver", e.target.value)} />
                </Field>
                <Field label="Caregiver's relationship to you" htmlFor="w-carerel" optional>
                  <Input id="w-carerel" value={data.caregiverRelationship} onChange={(e) => set("caregiverRelationship", e.target.value)} />
                </Field>
                <Field label="Child's current address" htmlFor="w-childaddr" optional className="md:col-span-2">
                  <Input id="w-childaddr" value={data.childCurrentAddress} onChange={(e) => set("childCurrentAddress", e.target.value)} />
                </Field>
                <Field label={foster ? "Reason for fostering" : "Reason for adoption"} htmlFor="w-reason" optional={foster} required={!foster} error={fe("w-reason")} className="md:col-span-2">
                  <Textarea id="w-reason" rows={3} value={data.reasonForApplication} onChange={(e) => set("reasonForApplication", e.target.value)} {...inv("w-reason")} />
                </Field>
              </div>
            </section>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-8">
            <p className="-mt-2 flex items-center gap-1 text-base text-muted">
              Fill in what you know
              <InfoTip label="About birth parents">Give what you know about the child's mother and father. Leave anything you do not know blank.</InfoTip>
            </p>
            {(["mother", "father"] as const).map((which) => {
              const p = data[which];
              const id = (f: string) => `${which}-${f}`;
              return (
                <section key={which} aria-labelledby={`${which}-h`}>
                  <h3 id={`${which}-h`} className="mb-4 text-lg font-semibold text-foreground">{which === "mother" ? "Mother" : "Father"}</h3>
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                    <Field label="First name" htmlFor={id("first")} optional>
                      <Input id={id("first")} value={p.firstName} onChange={(e) => setParent(which, "firstName", e.target.value)} />
                    </Field>
                    <Field label="Middle name" htmlFor={id("middle")} optional>
                      <Input id={id("middle")} value={p.middleName} onChange={(e) => setParent(which, "middleName", e.target.value)} />
                    </Field>
                    <Field label="Surname" htmlFor={id("surname")} optional>
                      <Input id={id("surname")} value={p.surname} onChange={(e) => setParent(which, "surname", e.target.value)} />
                    </Field>
                  </div>
                  <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
                    <Field label="Date of birth" htmlFor={id("dob")} optional>
                      <Input id={id("dob")} type="date" max={todayIso()} value={p.dateOfBirth} onChange={(e) => setParent(which, "dateOfBirth", e.target.value)} />
                    </Field>
                    <Field label="Country of birth, if not Guyana" htmlFor={id("cob")} optional>
                      <Input id={id("cob")} value={p.countryOfBirth} onChange={(e) => setParent(which, "countryOfBirth", e.target.value)} />
                    </Field>
                    <Field label="Relationship to you" htmlFor={id("rel")} optional>
                      <Input id={id("rel")} value={p.relationshipToApplicant} onChange={(e) => setParent(which, "relationshipToApplicant", e.target.value)} />
                    </Field>
                    <Field label="Last known address" htmlFor={id("addr")} optional>
                      <Input id={id("addr")} value={p.lastKnownAddress} onChange={(e) => setParent(which, "lastKnownAddress", e.target.value)} />
                    </Field>
                  </div>
                  <label htmlFor={id("deceased")} className="mt-5 flex min-h-[3rem] cursor-pointer items-center gap-3 text-base font-medium text-foreground">
                    <input
                      id={id("deceased")}
                      type="checkbox"
                      className="h-5 w-5 shrink-0 accent-[rgb(var(--primary))]"
                      checked={p.deceased}
                      onChange={(e) => setParent(which, "deceased", e.target.checked)}
                    />
                    Deceased
                  </label>
                  {p.deceased && (
                    <div className="mt-3 grid grid-cols-1 gap-5 md:grid-cols-2">
                      <Field label="Date of death" htmlFor={id("dod")} optional>
                        <Input id={id("dod")} type="date" max={todayIso()} value={p.dateOfDeath} onChange={(e) => setParent(which, "dateOfDeath", e.target.value)} />
                      </Field>
                      <Field label="Cause of death" htmlFor={id("cod")} optional>
                        <Input id={id("cod")} value={p.causeOfDeath} onChange={(e) => setParent(which, "causeOfDeath", e.target.value)} />
                      </Field>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <div className="-mt-2 flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-1 text-base text-muted">
                {MEDICAL_FITNESS_LABEL}, for each person below
                <InfoTip label={`Accepted documents: ${MEDICAL_FITNESS_LABEL}`}>
                  Accepted: {MEDICAL_FITNESS_ACCEPTED}. One for each applicant{foster ? "" : " and each child"}. Add a photo or scan of each one.
                </InfoTip>
              </p>
              {/* Demo helper: see DEMO_HELPERS in src/lib/demo.ts. */}
              <DemoFillAllButton
                disabled={medicalSlots.every((s) => data.medicals[s.key]?.fileName)}
                fillAll={async (load) => {
                  for (const s of medicalSlots) {
                    if (!data.medicals[s.key]?.fileName) pickMedicalFile(s.key, await load(`medical-${s.key}`));
                  }
                }}
              />
            </div>
            <ul className="space-y-4">
              {medicalSlots.map((s) => {
                const m = data.medicals[s.key];
                const fid = `m-${s.key}-file`;
                return (
                  <li key={s.key} className="rounded-lg border border-line p-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                          m?.fileName ? "bg-primary text-primary-fg" : "bg-ink-100 text-muted"
                        )}
                      >
                        {m?.fileName ? <Check className="h-4 w-4" strokeWidth={2.5} /> : <FileText className="h-4 w-4" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-base font-semibold text-foreground">
                          {s.label}
                          {s.required && <RequiredMark />}
                          {!s.required && <span className="ml-2 text-sm font-normal text-muted">Optional</span>}
                        </p>
                        {m?.fileName && <p className="truncate font-mono text-sm text-ink-700">{m.fileName}</p>}
                      </div>
                      {m?.fileName ? (
                        <div className="flex items-center gap-2">
                          <ViewDocumentButton name={`${s.label}: ${m.fileName}`} size="md" />
                          <Button variant="ghost" className="text-brand-700" onClick={() => setMedical(s.key, "fileName", "")} aria-label={`Remove file: ${s.label}`}>
                            <X aria-hidden="true" />
                            Remove
                          </Button>
                        </div>
                      ) : (
                        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                        <DemoUploadButton field={`medical-${s.key}`} label={s.label} onFile={(f) => pickMedicalFile(s.key, f)} />
                        <label
                          htmlFor={fid}
                          className={cn(
                            "btn-outline w-full cursor-pointer focus-within:ring-2 focus-within:ring-[rgb(var(--ring))] sm:w-auto",
                            err?.field === fid && "border-danger-500"
                          )}
                        >
                          <Paperclip className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
                          Add file
                          <span className="sr-only">: {s.label}</span>
                          <input
                            id={fid}
                            type="file"
                            className="sr-only"
                            accept=".pdf,.jpg,.jpeg,.png"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) pickMedicalFile(s.key, f);
                              e.target.value = "";
                            }}
                          />
                        </label>
                        </div>
                      )}
                    </div>
                    <FieldError id={fid} error={fe(fid)} />
                    <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                      <Field label="Doctor's name" htmlFor={`m-${s.key}-doctor`} required={s.required} error={fe(`m-${s.key}-doctor`)}>
                        <Input id={`m-${s.key}-doctor`} value={m?.doctorName ?? ""} onChange={(e) => setMedical(s.key, "doctorName", e.target.value)} {...inv(`m-${s.key}-doctor`)} />
                      </Field>
                      <Field label="Date of examination" htmlFor={`m-${s.key}-date`} required={s.required} error={fe(`m-${s.key}-date`)}>
                        <Input id={`m-${s.key}-date`} type="date" max={todayIso()} value={m?.examinedOn ?? ""} onChange={(e) => setMedical(s.key, "examinedOn", e.target.value)} {...inv(`m-${s.key}-date`)} />
                      </Field>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-4">
            <Summary
              title="Application"
              onEdit={() => setStep(0)}
              rows={[
                ["Type", data.type === "FOSTER" ? "Foster care" : "Adoption"],
                ["Region", region ? `Region ${region.number} · ${region.name}` : "—"],
                ["Marital status", MARITAL_STATUSES.find((m) => m.value === data.maritalStatus)?.label ?? "—"],
              ]}
            />
            <Summary
              title={joint ? "Applicants" : "Applicant"}
              onEdit={() => setStep(1)}
              rows={data.applicants.map((p, i) => [joint ? `Applicant ${i + 1}` : "Name", `${p.firstName} ${p.surname}`])}
            />
            <Summary title="References" onEdit={() => setStep(2)} rows={data.references.map((r, i) => [`Reference ${i + 1}`, r.name])} />
            <Summary
              title="Children"
              onEdit={() => setStep(3)}
              rows={
                (foster ? namedKids : data.children).length
                  ? (foster ? namedKids : data.children).map((k, i) => [`Child ${i + 1}`, `${k.firstName} ${k.surname}`])
                  : [["Children", "None named"]]
              }
            />
            <Summary
              title={MEDICAL_FITNESS_LABEL}
              onEdit={() => setStep(5)}
              rows={medicalSlots.map((s) => [s.label, data.medicals[s.key]?.fileName || "Not added"])}
            />

            <fieldset className="rounded-lg border border-line p-4 sm:p-5">
              <legend id="w-decl" tabIndex={-1} className="px-1 text-lg font-semibold text-foreground outline-none">
                I/We declare that
                <RequiredMark />
              </legend>
              <label htmlFor="decl-a" className="mt-2 flex min-h-[3rem] cursor-pointer items-start gap-3 py-3 text-base text-foreground">
                <input
                  id="decl-a"
                  type="checkbox"
                  className="mt-1 h-5 w-5 shrink-0 accent-[rgb(var(--primary))]"
                  checked={data.declNoPayment}
                  onChange={(e) => set("declNoPayment", e.target.checked)}
                />
                <span>{DECLARATION_A}</span>
              </label>
              <label htmlFor="decl-b" className="flex min-h-[3rem] cursor-pointer items-start gap-3 py-3 text-base text-foreground">
                <input
                  id="decl-b"
                  type="checkbox"
                  className="mt-1 h-5 w-5 shrink-0 accent-[rgb(var(--primary))]"
                  checked={data.declTrue}
                  onChange={(e) => set("declTrue", e.target.checked)}
                />
                <span>{DECLARATION_B}</span>
              </label>
              <FieldError id="w-decl" error={fe("w-decl")} />
            </fieldset>
          </div>
        )}
      </div>

      <div className="flex flex-col-reverse gap-3 rounded-b-xl border-t border-line bg-ink-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Button variant="secondary" onClick={back} disabled={step === 0 || busy} className="w-full sm:w-auto">
          <ChevronLeft aria-hidden="true" />
          Back
        </Button>
        <div className="flex w-full flex-col-reverse gap-3 sm:w-auto sm:flex-row sm:items-center">
          <SaveDraftButton
            onSave={() => void draft.saveNow(step, draftData(data))}
            status={draft.status}
            savedAt={draft.savedAt}
            disabled={!draft.ready || busy}
          />
          {step < STEPS.length - 1 ? (
            <Button onClick={next} disabled={!draft.ready} className="w-full sm:w-auto">
              Continue
              <ChevronRight aria-hidden="true" />
            </Button>
          ) : (
            <Button onClick={submit} loading={busy} disabled={!draft.ready} className="w-full sm:w-auto">
              <Send aria-hidden="true" />
              Submit application
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function FieldError({ id, error }: { id: string; error?: string }) {
  if (!error) return null;
  return (
    <p id={`${id}-error`} role="alert" className="mt-1.5 text-[0.9375rem] font-medium text-danger-700">
      {error}
    </p>
  );
}

function Tile({
  selected,
  onClick,
  icon,
  label,
  large,
}: {
  selected: boolean;
  onClick: () => void;
  icon?: React.ReactNode;
  label: string;
  large?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 rounded-lg border bg-surface px-4 text-left text-base font-semibold text-foreground shadow-xs transition-[border-color,background-color] duration-150",
        large ? "min-h-[4.5rem] text-lg" : "min-h-[3.25rem]",
        selected ? "border-primary bg-brand-50 ring-1 ring-primary" : "border-line-strong hover:border-ink-400"
      )}
    >
      {icon && (
        <span
          aria-hidden="true"
          className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-md", selected ? "bg-surface text-brand-700" : "bg-brand-50 text-brand-700")}
        >
          {icon}
        </span>
      )}
      <span className="min-w-0 flex-1">{label}</span>
      {selected && <Check className="h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />}
    </button>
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
        {rows.map(([k, v], i) => (
          <div key={`${k}-${i}`} className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] sm:gap-4">
            <dt className="text-base text-muted">{k}</dt>
            <dd className="break-words text-base font-medium text-foreground">{v || "—"}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
