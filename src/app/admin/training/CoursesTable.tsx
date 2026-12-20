"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/cn";

export interface CourseRow {
  id: string;
  title: string;
  contentType: string;
  url: string | null;
  recommended: boolean;
  positions: string[]; // empty = all positions
  dueWithinDays: number | null;
}

const POSITIONS = [
  { value: "DIRECTOR", label: "Director" },
  { value: "CAREGIVER", label: "Caregiver" },
  { value: "ASSISTANT", label: "Assistant" },
  { value: "COOK", label: "Cook" },
  { value: "OTHER", label: "Other" },
] as const;

// One grid for the header and every row so the columns line up; stacked below lg.
const GRID = "grid gap-3 lg:grid-cols-[minmax(0,1fr)_8rem_minmax(0,2.1fr)_8.5rem_5.5rem] lg:items-center lg:gap-5";

const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));

function CourseEditor({ course }: { course: CourseRow }) {
  const router = useRouter();
  const [recommended, setRecommended] = React.useState(course.recommended);
  const [positions, setPositions] = React.useState<string[]>(course.positions);
  const [due, setDue] = React.useState(course.dueWithinDays === null ? "" : String(course.dueWithinDays));
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const dueValue = due.trim() === "" ? null : Number(due);
  const dueValid = dueValue === null || (Number.isInteger(dueValue) && dueValue >= 1 && dueValue <= 3650);
  const dirty = recommended !== course.recommended || !sameSet(positions, course.positions) || dueValue !== course.dueWithinDays;
  const safeUrl = course.url && /^https?:\/\//i.test(course.url) ? course.url : null;

  async function save() {
    if (!dueValid) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/training/courses", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: course.id, recommended, positions, dueWithinDays: dueValue }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(typeof data?.error === "string" ? data.error : `Save failed (${res.status})`);
        return;
      }
      toast.success("Course saved");
      router.refresh();
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  const toggle = (p: string) => setPositions((cur) => (cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p]));
  const dueId = `due-${course.id}`;
  const recId = `rec-${course.id}`;

  return (
    <li className={cn(GRID, "border-t border-line px-5 py-4 first:border-t-0")}>
      <div className="min-w-0">
        {safeUrl ? (
          <a href={safeUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-1 font-semibold text-foreground hover:text-brand-700 hover:underline">
            {course.title}
            <ExternalLink className="mt-1 h-3.5 w-3.5 shrink-0 text-ink-400" aria-hidden="true" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        ) : (
          <span className="font-semibold text-foreground">{course.title}</span>
        )}
        <div className="text-sm text-muted">{course.contentType === "SPECIALIZATION" ? "Specialization" : "Course"}</div>
      </div>
      <div className="flex min-h-[2.5rem] items-center gap-2">
        <Checkbox id={recId} checked={recommended} onCheckedChange={(v) => setRecommended(v === true)} />
        <label htmlFor={recId} className="cursor-pointer text-base">
          <span className="lg:sr-only">Recommended: </span>
          {recommended ? "Yes" : "No"}
        </label>
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Positions for ${course.title}`}>
          {POSITIONS.map((p) => {
            const on = positions.includes(p.value);
            return (
              <button
                key={p.value}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(p.value)}
                className={cn(
                  "min-h-[2.25rem] rounded-full border px-2.5 text-[0.9375rem] font-medium transition-colors",
                  on ? "border-primary bg-brand-50 text-brand-700" : "border-line-strong bg-surface text-muted hover:bg-ink-50"
                )}
              >
                {p.label}
              </button>
            );
          })}
        </div>
        {positions.length === 0 && <div className="mt-1 text-sm text-muted">All positions</div>}
      </div>
      <div className="flex items-center gap-3">
        <label htmlFor={dueId} className="text-base text-muted lg:sr-only">
          Due within (days)
        </label>
        <input
          id={dueId}
          type="number"
          inputMode="numeric"
          min={1}
          max={3650}
          value={due}
          placeholder="—"
          onChange={(e) => setDue(e.target.value)}
          aria-invalid={!dueValid}
          className="input tabular w-24"
        />
      </div>
      <div className="lg:text-right">
        <Button size="sm" variant="secondary" onClick={save} loading={busy} disabled={!dirty || !dueValid}>
          Save
        </Button>
        {error && (
          <p role="alert" className="mt-1 text-sm text-danger-700">
            {error}
          </p>
        )}
      </div>
    </li>
  );
}

export function CoursesTable({ courses }: { courses: CourseRow[] }) {
  return (
    <div className="card overflow-hidden">
      <div
        aria-hidden="true"
        className={cn(GRID, "hidden border-b border-line bg-ink-50 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-muted lg:grid")}
      >
        <span>Course</span>
        <span>Recommended</span>
        <span>Positions</span>
        <span>Due within (days)</span>
        <span />
      </div>
      <ul aria-label="Recommended courses">
        {courses.map((c) => (
          <CourseEditor key={`${c.id}-${c.recommended}-${c.positions.join(",")}-${c.dueWithinDays}`} course={c} />
        ))}
      </ul>
    </div>
  );
}
