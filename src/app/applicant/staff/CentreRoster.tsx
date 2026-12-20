"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Award,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  GraduationCap,
  MailPlus,
  MoreHorizontal,
  Pencil,
  Send,
  Upload,
  UserMinus,
  UserPlus,
  Users,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { InfoTip, TipLabel } from "@/components/ui/InfoTip";
import { Input } from "@/components/ui/input";
import { Field, RequiredLegend, RequiredMark } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StatTile } from "@/components/ui/stat-tile";
import { toast } from "@/components/ui/toast";
import {
  inviteBlockReason,
  isCourseraVerifyUrl,
  type CourseProgressState,
} from "@/app/api/training/staff/_lib/rules";

// ── Props (plain data from the server page) ────────────────────────────

export interface RosterCourse {
  id: string;
  title: string;
  contentType: string;
}

export interface RosterStaffCourse {
  courseId: string;
  title: string;
  url: string | null;
  contentType: string;
  approxHours: number | null;
  state: CourseProgressState;
  progress: number | null;
  verifyUrl: string | null;
}

export interface RosterStaff {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  position: string;
  status: string;
  startedAt: string; // YYYY-MM-DD
  endedAt: string | null;
  trainingState: string;
  completed: number;
  applicable: number;
  percent: number | null;
  averageProgress: number | null;
  unverified: number;
  courses: RosterStaffCourse[];
}

export interface RosterCentre {
  id: string;
  name: string;
  status: string;
  region: string;
  activeStaff: number;
  invited: number;
  percent: number | null;
  unverified: number;
  staff: RosterStaff[];
}

// ── Labels ─────────────────────────────────────────────────────────────

const POSITIONS: { value: string; label: string }[] = [
  { value: "DIRECTOR", label: "Director" },
  { value: "CAREGIVER", label: "Caregiver" },
  { value: "ASSISTANT", label: "Assistant" },
  { value: "COOK", label: "Cook" },
  { value: "OTHER", label: "Other" },
];
const positionLabel = (p: string) => POSITIONS.find((x) => x.value === p)?.label ?? p;

const TRAINING: Record<string, { label: string; tone: BadgeTone }> = {
  NOT_INVITED: { label: "Not invited", tone: "neutral" },
  INVITED: { label: "Invited", tone: "info" },
  MEMBER: { label: "Member", tone: "success" },
  REMOVED: { label: "Removed", tone: "neutral" },
};

const COURSE_STATE: Record<CourseProgressState, { label: string; tone: BadgeTone }> = {
  COMPLETED: { label: "Completed", tone: "success" },
  AWAITING_CHECK: { label: "Awaiting CPA check", tone: "warn" },
  IN_PROGRESS: { label: "In progress", tone: "info" },
  NOT_STARTED: { label: "Not started", tone: "neutral" },
};

const fmtDay = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function todayLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// ── Requests ───────────────────────────────────────────────────────────

interface RowError {
  line: number;
  field?: string;
  message: string;
}
type SendResult = { ok: true; data: any } | { ok: false; error: string; field?: string; errors?: RowError[] };

async function send(url: string, method: "POST" | "PATCH", body: unknown): Promise<SendResult> {
  try {
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (res.ok) return { ok: true, data };
    const fallback =
      res.status === 401
        ? "Your session has ended. Sign in again."
        : res.status === 403
          ? "You do not have access to this action."
          : `Request failed (${res.status})`;
    return {
      ok: false,
      error: typeof data?.error === "string" ? data.error : fallback,
      field: typeof data?.field === "string" ? data.field : undefined,
      errors: Array.isArray(data?.errors) ? data.errors : undefined,
    };
  } catch {
    return { ok: false, error: "Could not reach the server. Check your connection and try again." };
  }
}

function ErrorLine({ error }: { error: string }) {
  return (
    <p role="alert" className="mt-4 flex items-start gap-2 text-[0.9375rem] font-medium text-danger-700">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      {error}
    </p>
  );
}

// ── Centre roster ──────────────────────────────────────────────────────

type DialogState =
  | { kind: "add" }
  | { kind: "upload" }
  | { kind: "edit" | "invite" | "left" | "cert"; staff: RosterStaff }
  | null;

export function CentreRoster({
  centre,
  courses,
  templateHeader,
  canImport,
  canAddCertificate,
}: {
  centre: RosterCentre;
  courses: RosterCourse[];
  templateHeader: string;
  canImport: boolean;
  canAddCertificate: boolean;
}) {
  const [dialog, setDialog] = React.useState<DialogState>(null);
  const [open, setOpen] = React.useState<Set<string>>(new Set());
  const active = centre.status === "ACTIVE";
  const headingId = `centre-${centre.id}`;
  const close = () => setDialog(null);

  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <section aria-labelledby={headingId} className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h2 id={headingId} className="flex flex-wrap items-center gap-2 text-xl font-semibold text-foreground">
            {centre.name}
            {!active && <Badge tone="warn">{centre.status.charAt(0) + centre.status.slice(1).toLowerCase()}</Badge>}
          </h2>
          {centre.region && <p className="text-[0.9375rem] text-muted">{centre.region}</p>}
        </div>
        {active && (
          <div className="flex flex-wrap gap-2">
            {canImport && (
              <Button variant="secondary" onClick={() => setDialog({ kind: "upload" })}>
                <Upload aria-hidden="true" />
                Upload CSV
              </Button>
            )}
            <Button onClick={() => setDialog({ kind: "add" })}>
              <UserPlus aria-hidden="true" />
              Add staff
            </Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile className="h-full" label="Active staff" value={centre.activeStaff} tone="neutral" icon={<Users />} />
        <StatTile className="h-full" label="Invited" value={centre.invited} tone="info" icon={<MailPlus />} />
        <StatTile
          className="h-full"
          label="Courses complete"
          value={centre.percent === null ? "–" : `${centre.percent}%`}
          tone="success"
          icon={<GraduationCap />}
          info="Recommended courses completed by active staff, out of all the recommended courses that apply to their positions. Certificates count once the CPA has checked them."
        />
        <StatTile
          className="h-full"
          label="Awaiting check"
          value={centre.unverified}
          tone="warn"
          icon={<Clock />}
          info="Certificates you added that a CPA officer has not checked yet."
        />
      </div>

      {centre.staff.length === 0 ? (
        <EmptyState
          icon={<Users />}
          title="No staff yet"
          action={
            active ? (
              <Button onClick={() => setDialog({ kind: "add" })}>
                <UserPlus aria-hidden="true" />
                Add staff
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="relative w-full overflow-x-auto">
            <table className="table">
              <caption className="sr-only">Staff at {centre.name}</caption>
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Position</th>
                  <th scope="col">Status</th>
                  <th scope="col">Training</th>
                  <th scope="col">
                    <span className="inline-flex items-center gap-1">
                      Progress
                      <InfoTip label="About progress">
                        Recommended courses completed, out of those that apply to the person&apos;s position.
                      </InfoTip>
                    </span>
                  </th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {centre.staff.map((s) => (
                  <StaffRow
                    key={s.id}
                    staff={s}
                    expanded={open.has(s.id)}
                    onToggle={() => toggle(s.id)}
                    centreActive={active}
                    canAddCertificate={canAddCertificate}
                    onAction={(kind) => setDialog({ kind, staff: s })}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(dialog?.kind === "add" || dialog?.kind === "edit") && (
        <StaffFormDialog
          facilityId={centre.id}
          centreName={centre.name}
          staff={dialog.kind === "edit" ? dialog.staff : undefined}
          onClose={close}
        />
      )}
      {dialog?.kind === "upload" && (
        <UploadDialog facilityId={centre.id} centreName={centre.name} templateHeader={templateHeader} onClose={close} />
      )}
      {dialog?.kind === "invite" && <InviteDialog staff={dialog.staff} onClose={close} />}
      {dialog?.kind === "left" && <LeftDialog staff={dialog.staff} onClose={close} />}
      {dialog?.kind === "cert" && <CertificateDialog staff={dialog.staff} courses={courses} onClose={close} />}
    </section>
  );
}

// ── Row and detail ─────────────────────────────────────────────────────

function StaffRow({
  staff: s,
  expanded,
  onToggle,
  centreActive,
  canAddCertificate,
  onAction,
}: {
  staff: RosterStaff;
  expanded: boolean;
  onToggle: () => void;
  centreActive: boolean;
  canAddCertificate: boolean;
  onAction: (kind: "edit" | "invite" | "left" | "cert") => void;
}) {
  const isActive = s.status === "ACTIVE";
  const canInvite = centreActive && inviteBlockReason(s) === null;
  const inviteHint = isActive && !s.email && s.trainingState !== "INVITED" && s.trainingState !== "MEMBER";
  const training = TRAINING[s.trainingState] ?? { label: s.trainingState, tone: "neutral" as BadgeTone };
  const detailId = `staff-detail-${s.id}`;
  const pct = s.applicable > 0 ? Math.round((s.completed / s.applicable) * 100) : 0;

  return (
    <>
      <tr className={cn(!isActive && "text-muted")}>
        <td className="min-w-[12rem]">
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={expanded}
            aria-controls={detailId}
            className="inline-flex min-h-[2.75rem] items-center gap-1.5 text-left font-medium text-foreground hover:text-brand-700"
          >
            {expanded ? (
              <ChevronDown className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            ) : (
              <ChevronRight className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            )}
            <span className={cn(!isActive && "text-muted")}>{s.fullName}</span>
          </button>
        </td>
        <td className="whitespace-nowrap">{positionLabel(s.position)}</td>
        <td>
          <Badge tone={isActive ? "success" : "neutral"} dot>
            {isActive ? "Active" : "Left"}
          </Badge>
        </td>
        <td>
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <Badge tone={training.tone}>{training.label}</Badge>
            {s.unverified > 0 && (
              <Badge tone="warn" size="sm">
                Awaiting CPA check
              </Badge>
            )}
          </div>
        </td>
        <td className="whitespace-nowrap">
          {s.applicable > 0 ? (
            <div className="flex items-center gap-2.5">
              <div aria-hidden="true" className="h-2 w-20 overflow-hidden rounded-full bg-ink-100">
                <div className="h-full rounded-full bg-brand-600" style={{ width: `${pct}%` }} />
              </div>
              <span className="tabular text-[0.9375rem]">
                {s.completed} of {s.applicable}
              </span>
            </div>
          ) : (
            <span className="text-muted">–</span>
          )}
        </td>
        <td className="w-12 text-right">
          {isActive && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${s.fullName}`}>
                  <MoreHorizontal aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                {canInvite && (
                  <DropdownMenuItem onSelect={() => onAction("invite")}>
                    <Send aria-hidden="true" />
                    Invite
                  </DropdownMenuItem>
                )}
                {inviteHint && centreActive && (
                  <DropdownMenuItem disabled>
                    <Send aria-hidden="true" />
                    Invite (add an email first)
                  </DropdownMenuItem>
                )}
                {canAddCertificate && (
                  <DropdownMenuItem onSelect={() => onAction("cert")}>
                    <Award aria-hidden="true" />
                    Add certificate
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onSelect={() => onAction("edit")}>
                  <Pencil aria-hidden="true" />
                  Edit details
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem tone="danger" onSelect={() => onAction("left")}>
                  <UserMinus aria-hidden="true" />
                  Mark as left
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </td>
      </tr>
      {expanded && (
        <tr id={detailId}>
          <td colSpan={6} className="bg-ink-50/60">
            <StaffDetail staff={s} />
          </td>
        </tr>
      )}
    </>
  );
}

function StaffDetail({ staff: s }: { staff: RosterStaff }) {
  return (
    <div className="space-y-4 py-2">
      <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-[0.9375rem] sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <dt className="text-muted">Email</dt>
          <dd className="text-foreground [overflow-wrap:anywhere]">{s.email ?? "–"}</dd>
        </div>
        <div>
          <dt className="text-muted">Phone</dt>
          <dd className="text-foreground">{s.phone ?? "–"}</dd>
        </div>
        <div>
          <dt className="text-muted">Started</dt>
          <dd className="text-foreground">{fmtDay(s.startedAt)}</dd>
        </div>
        <div>
          <dt className="text-muted">Left</dt>
          <dd className="text-foreground">{s.endedAt ? fmtDay(s.endedAt) : "–"}</dd>
        </div>
      </dl>

      {s.courses.length === 0 ? (
        <p className="text-[0.9375rem] text-muted">No courses</p>
      ) : (
        <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
          {s.courses.map((c) => {
            const state = COURSE_STATE[c.state];
            return (
              <li key={c.courseId} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  {c.url ? (
                    <a
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-brand-700 underline-offset-4 hover:underline"
                    >
                      {c.title}
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="sr-only">(opens Coursera in a new tab)</span>
                    </a>
                  ) : (
                    <span className="font-medium text-foreground">{c.title}</span>
                  )}
                  <p className="text-sm text-muted">
                    {c.contentType === "SPECIALIZATION" ? "Specialization" : "Course"}
                    {c.approxHours ? ` · about ${c.approxHours} hours` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  {c.state === "IN_PROGRESS" && c.progress !== null && (
                    <span className="tabular text-[0.9375rem] text-muted">{c.progress}%</span>
                  )}
                  {c.verifyUrl && (
                    <a
                      href={c.verifyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-brand-700 underline-offset-4 hover:underline"
                    >
                      Certificate
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  )}
                  <Badge tone={state.tone}>{state.label}</Badge>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// ── Dialogs ────────────────────────────────────────────────────────────

function useDone(onClose: () => void) {
  const router = useRouter();
  return (message: string) => {
    toast.success(message);
    onClose();
    router.refresh();
  };
}

function StaffFormDialog({
  facilityId,
  centreName,
  staff,
  onClose,
}: {
  facilityId: string;
  centreName: string;
  staff?: RosterStaff;
  onClose: () => void;
}) {
  const done = useDone(onClose);
  const [form, setForm] = React.useState({
    fullName: staff?.fullName ?? "",
    email: staff?.email ?? "",
    phone: staff?.phone ?? "",
    position: staff?.position ?? "",
    startDate: staff?.startedAt ?? "",
  });
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  const today = todayLocal();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const missing: Record<string, string> = {};
    if (form.fullName.trim().length < 2) missing.fullName = "Enter the full name.";
    if (!form.position) missing.position = "Choose a position.";
    if (!form.startDate) missing.startDate = "Enter the start date.";
    setErrors(missing);
    setError(null);
    if (Object.keys(missing).length) return;

    setBusy(true);
    const body = staff
      ? { fullName: form.fullName, email: form.email, phone: form.phone, position: form.position, startDate: form.startDate }
      : { facilityId, ...form };
    const res = staff ? await send(`/api/training/staff/${staff.id}`, "PATCH", body) : await send("/api/training/staff", "POST", body);
    setBusy(false);
    if (!res.ok) {
      if (res.field && res.field in form) setErrors({ [res.field]: res.error });
      else setError(res.error);
      return;
    }
    done(staff ? "Details saved" : "Staff member added");
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{staff ? "Edit details" : "Add staff"}</DialogTitle>
          <p className="text-base text-muted">{centreName}</p>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-4">
          <RequiredLegend />
          <Field label="Full name" htmlFor="st-name" required error={errors.fullName}>
            <Input
              id="st-name"
              autoComplete="off"
              value={form.fullName}
              onChange={(e) => set("fullName")(e.target.value)}
              aria-invalid={!!errors.fullName || undefined}
            />
          </Field>
          <Field
            label="Email"
            htmlFor="st-email"
            optional
            error={errors.email}
            info="Used only to send the Coursera invitation."
          >
            <Input
              id="st-email"
              type="email"
              autoComplete="off"
              value={form.email}
              onChange={(e) => set("email")(e.target.value)}
              aria-invalid={!!errors.email || undefined}
            />
          </Field>
          <Field label="Phone" htmlFor="st-phone" optional error={errors.phone}>
            <Input
              id="st-phone"
              type="tel"
              autoComplete="off"
              value={form.phone}
              onChange={(e) => set("phone")(e.target.value)}
              aria-invalid={!!errors.phone || undefined}
            />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Position" htmlFor="st-position" required error={errors.position}>
              <Select value={form.position} onValueChange={set("position")}>
                <SelectTrigger id="st-position" aria-required aria-invalid={!!errors.position || undefined}>
                  <SelectValue placeholder="Choose" />
                </SelectTrigger>
                <SelectContent>
                  {POSITIONS.map((p) => (
                    <SelectItem key={p.value} value={p.value}>
                      {p.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Start date" htmlFor="st-start" required error={errors.startDate}>
              <Input
                id="st-start"
                type="date"
                max={today}
                value={form.startDate}
                onChange={(e) => set("startDate")(e.target.value)}
                aria-invalid={!!errors.startDate || undefined}
              />
            </Field>
          </div>
          {error && <ErrorLine error={error} />}
          <DialogFooter>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={busy}>
              {staff ? "Save" : "Add staff"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function UploadDialog({
  facilityId,
  centreName,
  templateHeader,
  onClose,
}: {
  facilityId: string;
  centreName: string;
  templateHeader: string;
  onClose: () => void;
}) {
  const done = useDone(onClose);
  const [file, setFile] = React.useState<File | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [rowErrors, setRowErrors] = React.useState<RowError[]>([]);
  const [busy, setBusy] = React.useState(false);
  const template = `data:text/csv;charset=utf-8,${encodeURIComponent(`${templateHeader}\r\n`)}`;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setRowErrors([]);
    if (!file) return setError("Choose a CSV file.");
    if (file.size > 200_000) return setError("The file is too large.");
    setBusy(true);
    const csv = await file.text().catch(() => "");
    const res = await send("/api/training/staff/import", "POST", { facilityId, csv });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      setRowErrors(res.errors ?? []);
      return;
    }
    const n = res.data?.added ?? 0;
    done(`${n} staff ${n === 1 ? "member" : "members"} added`);
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-1">
            Upload CSV
            <InfoTip label="About the staff file">
              One row per person with the columns in the template. Position is one of Director, Caregiver, Assistant, Cook or
              Other. Dates are YYYY-MM-DD or DD/MM/YYYY. If any row has a problem, nothing is added.
            </InfoTip>
          </DialogTitle>
          <p className="text-base text-muted">{centreName}</p>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-4">
          <a href={template} download="staff-roster-template.csv" className="btn-outline min-h-[2.5rem] px-3.5 py-1.5 text-[0.9375rem]">
            <Download className="h-4 w-4" aria-hidden="true" />
            Download template
          </a>
          <Field label="CSV file" htmlFor="st-file" required>
            <Input
              id="st-file"
              type="file"
              accept=".csv,text/csv"
              className="h-auto py-2"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setError(null);
                setRowErrors([]);
              }}
            />
          </Field>
          {error && <ErrorLine error={error} />}
          {rowErrors.length > 0 && (
            <ul
              aria-label="Problems in the file"
              className="max-h-56 space-y-1 overflow-y-auto rounded-lg border border-danger-200 bg-danger-50 px-4 py-3 text-[0.9375rem] text-danger-700"
            >
              {rowErrors.map((r, i) => (
                <li key={`${r.line}-${i}`}>
                  <span className="font-semibold">Line {r.line}</span>
                  {r.field ? ` · ${r.field}` : ""}: {r.message}
                </li>
              ))}
            </ul>
          )}
          <DialogFooter>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={busy}>
              <Upload aria-hidden="true" />
              Upload
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function InviteDialog({ staff, onClose }: { staff: RosterStaff; onClose: () => void }) {
  const done = useDone(onClose);
  const [consent, setConsent] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  async function submit() {
    setError(null);
    if (!consent) return setError("Confirm the staff member's consent.");
    setBusy(true);
    const res = await send(`/api/training/staff/${staff.id}/invite`, "POST", { consent: true });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    done(`Invite sent to ${staff.fullName}`);
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Invite to Coursera</DialogTitle>
        </DialogHeader>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-base">
          <dt className="text-muted">Name</dt>
          <dd className="font-medium text-foreground">{staff.fullName}</dd>
          <dt className="text-muted">Email</dt>
          <dd className="break-all font-medium text-foreground">{staff.email}</dd>
        </dl>
        <div className="mt-5 flex items-start gap-3 rounded-lg border border-line bg-ink-50 p-3">
          <Checkbox
            id="st-consent"
            checked={consent}
            onCheckedChange={(v) => {
              setConsent(v === true);
              setError(null);
            }}
            aria-required
            aria-invalid={(!!error && !consent) || undefined}
            className="mt-1"
          />
          <label htmlFor="st-consent" className="text-base leading-snug text-foreground">
            <TipLabel
              text="The staff member agrees to be invited"
              after={<RequiredMark />}
              tip={
                <InfoTip label="What is sent to Coursera">
                  Coursera receives the name, the email address and a portal reference number. No national ID or e-ID is
                  sent.
                </InfoTip>
              }
            />
          </label>
        </div>
        {error && <ErrorLine error={error} />}
        <DialogFooter>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button loading={busy} onClick={submit}>
            <Send aria-hidden="true" />
            Send invite
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function LeftDialog({ staff, onClose }: { staff: RosterStaff; onClose: () => void }) {
  const done = useDone(onClose);
  const today = todayLocal();
  const [endDate, setEndDate] = React.useState(today);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const removesMembership = staff.trainingState === "INVITED" || staff.trainingState === "MEMBER";

  async function submit() {
    setError(null);
    if (!endDate) return setError("Enter the last day.");
    setBusy(true);
    const res = await send(`/api/training/staff/${staff.id}`, "PATCH", { status: "LEFT", endDate });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    done(`${staff.fullName} marked as left`);
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-1">
            Mark as left
            {removesMembership && (
              <InfoTip label="About leaving">Their place in the Coursera programme is also removed.</InfoTip>
            )}
          </DialogTitle>
          <p className="text-base text-muted">{staff.fullName}</p>
        </DialogHeader>
        <Field label="Last day" htmlFor="st-end" required>
          <Input
            id="st-end"
            type="date"
            min={staff.startedAt}
            max={today}
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-invalid={!!error || undefined}
          />
        </Field>
        {error && <ErrorLine error={error} />}
        <DialogFooter>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" loading={busy} onClick={submit}>
            <UserMinus aria-hidden="true" />
            Mark as left
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CertificateDialog({ staff, courses, onClose }: { staff: RosterStaff; courses: RosterCourse[]; onClose: () => void }) {
  const done = useDone(onClose);
  const [courseId, setCourseId] = React.useState("");
  const [verifyUrl, setVerifyUrl] = React.useState("");
  const [errors, setErrors] = React.useState<{ courseId?: string; verifyUrl?: string }>({});
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!courseId) next.courseId = "Choose a course.";
    if (!verifyUrl.trim()) next.verifyUrl = "Enter the certificate link.";
    else if (!isCourseraVerifyUrl(verifyUrl)) next.verifyUrl = "Use a coursera.org certificate link.";
    setErrors(next);
    setError(null);
    if (Object.keys(next).length) return;

    setBusy(true);
    const res = await send("/api/training/records", "POST", { staffId: staff.id, courseId, verifyUrl: verifyUrl.trim() });
    setBusy(false);
    if (!res.ok) {
      if (res.field === "courseId" || res.field === "verifyUrl") setErrors({ [res.field]: res.error });
      else setError(res.error);
      return;
    }
    done("Certificate added. Awaiting CPA check");
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-1">
            Add certificate
            <InfoTip label="About certificates">
              For a Coursera course finished outside this programme. It counts once a CPA officer has checked it.
            </InfoTip>
          </DialogTitle>
          <p className="text-base text-muted">{staff.fullName}</p>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="space-y-4">
          <RequiredLegend />
          <Field label="Course" htmlFor="st-course" required error={errors.courseId}>
            <Select value={courseId} onValueChange={setCourseId}>
              <SelectTrigger id="st-course" aria-required aria-invalid={!!errors.courseId || undefined}>
                <SelectValue placeholder="Choose a course" />
              </SelectTrigger>
              <SelectContent>
                {courses.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.title}
                    {c.contentType === "SPECIALIZATION" ? " (Specialization)" : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field
            label="Certificate link"
            htmlFor="st-verify"
            required
            error={errors.verifyUrl}
            info={
              <>
                The link on the Coursera certificate, for example https://coursera.org/verify/ABC123 or
                https://www.coursera.org/account/accomplishments/certificate/ABC123.
              </>
            }
          >
            <Input
              id="st-verify"
              type="url"
              inputMode="url"
              autoComplete="off"
              placeholder="https://coursera.org/verify/..."
              value={verifyUrl}
              onChange={(e) => setVerifyUrl(e.target.value)}
              aria-invalid={!!errors.verifyUrl || undefined}
            />
          </Field>
          {error && <ErrorLine error={error} />}
          <DialogFooter>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={busy}>
              <Award aria-hidden="true" />
              Add certificate
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
