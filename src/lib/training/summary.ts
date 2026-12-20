// Completion figures for workforce training, per staff member, centre and
// region. Pure functions over plain data, shared by every training screen.
//
// Rules:
//   - Applicable content: recommended, and either no positions listed (all
//     positions) or the staff member's position is listed.
//   - "% complete" = applicable COURSES completed / applicable courses.
//     Specializations are counted separately as completed or not, and never
//     enter the percentage or the average.
//   - "Average progress" averages COURSE progress only (a missing record is
//     0).
//   - A MANUAL record not yet confirmed by an officer is not counted as
//     completed: it is counted in `unverifiedManual` instead.
//   - Centre and region figures count ACTIVE staff only.

export interface SummaryCourse {
  id: string;
  contentType: "COURSE" | "SPECIALIZATION" | string;
  recommended: boolean;
  positions: string | null; // comma list; empty = all positions
}

export interface SummaryRecord {
  courseId: string;
  overallProgress: number | null;
  isCompleted: boolean;
  source: string;
  verifiedById: string | null;
}

export interface SummaryStaff {
  id: string;
  facilityId: string;
  position: string;
  status: string; // ACTIVE | LEFT
  trainingState: string; // NOT_INVITED | INVITED | MEMBER | REMOVED
  records: SummaryRecord[];
}

export interface StaffSummary {
  staffId: string;
  applicable: number; // applicable courses
  completed: number; // courses completed
  percent: number | null; // courses only; null when no course applies
  specializationsApplicable: number;
  specializationsCompleted: number;
  averageProgress: number | null; // courses only; null when no course applies
  unverifiedManual: number;
}

export interface CentreSummary {
  facilityId: string;
  activeStaff: number;
  invited: number; // INVITED or MEMBER
  members: number;
  notInvited: number;
  fullyTrained: number; // active staff with every applicable course completed
  applicable: number;
  completed: number;
  specializationsApplicable: number;
  specializationsCompleted: number;
  percent: number | null;
  averageProgress: number | null;
  unverifiedManual: number;
}

export interface RegionSummary extends Omit<CentreSummary, "facilityId"> {
  regionId: string;
  centres: number;
}

const pct = (num: number, den: number) => (den > 0 ? Math.round((num / den) * 100) : null);

export function appliesToPosition(course: SummaryCourse, position: string): boolean {
  if (!course.recommended) return false;
  const list = (course.positions ?? "")
    .split(",")
    .map((p) => p.trim().toUpperCase())
    .filter(Boolean);
  return list.length === 0 || list.includes(position.toUpperCase());
}

export function isUnverifiedManual(r: SummaryRecord): boolean {
  return r.source === "MANUAL" && !r.verifiedById;
}

/** Completed and, for a manual certificate, confirmed by an officer. */
export function countsAsCompleted(r: SummaryRecord): boolean {
  return r.isCompleted && !isUnverifiedManual(r);
}

export function staffSummary(staff: SummaryStaff, courses: SummaryCourse[]): StaffSummary {
  const applicable = courses.filter((c) => appliesToPosition(c, staff.position));
  const byCourse = new Map(staff.records.map((r) => [r.courseId, r]));

  let completed = 0;
  let progressSum = 0;
  let courseCount = 0;
  let specApplicable = 0;
  let specCompleted = 0;
  for (const c of applicable) {
    const r = byCourse.get(c.id);
    const done = !!r && countsAsCompleted(r);
    if (c.contentType === "COURSE") {
      courseCount++;
      if (done) completed++;
      progressSum += done ? 100 : r && !isUnverifiedManual(r) ? r.overallProgress ?? 0 : 0;
    } else {
      specApplicable++;
      if (done) specCompleted++;
    }
  }

  return {
    staffId: staff.id,
    applicable: courseCount,
    completed,
    percent: pct(completed, courseCount),
    specializationsApplicable: specApplicable,
    specializationsCompleted: specCompleted,
    averageProgress: courseCount > 0 ? Math.round(progressSum / courseCount) : null,
    unverifiedManual: staff.records.filter(isUnverifiedManual).length,
  };
}

interface Totals {
  activeStaff: number;
  invited: number;
  members: number;
  notInvited: number;
  fullyTrained: number;
  applicable: number;
  completed: number;
  specializationsApplicable: number;
  specializationsCompleted: number;
  progressSum: number;
  progressCount: number;
  unverifiedManual: number;
}

const emptyTotals = (): Totals => ({
  activeStaff: 0,
  invited: 0,
  members: 0,
  notInvited: 0,
  fullyTrained: 0,
  applicable: 0,
  completed: 0,
  specializationsApplicable: 0,
  specializationsCompleted: 0,
  progressSum: 0,
  progressCount: 0,
  unverifiedManual: 0,
});

function addStaff(t: Totals, s: SummaryStaff, courses: SummaryCourse[]): void {
  if (s.status !== "ACTIVE") return;
  const sum = staffSummary(s, courses);
  t.activeStaff++;
  if (s.trainingState === "INVITED" || s.trainingState === "MEMBER") t.invited++;
  if (s.trainingState === "MEMBER") t.members++;
  if (s.trainingState === "NOT_INVITED") t.notInvited++;
  if (sum.applicable > 0 && sum.completed === sum.applicable) t.fullyTrained++;
  t.applicable += sum.applicable;
  t.completed += sum.completed;
  t.specializationsApplicable += sum.specializationsApplicable;
  t.specializationsCompleted += sum.specializationsCompleted;
  if (sum.averageProgress !== null) {
    t.progressSum += sum.averageProgress;
    t.progressCount++;
  }
  t.unverifiedManual += sum.unverifiedManual;
}

function finish(t: Totals) {
  const { progressSum, progressCount, ...rest } = t;
  return {
    ...rest,
    percent: pct(t.completed, t.applicable),
    averageProgress: progressCount > 0 ? Math.round(progressSum / progressCount) : null,
  };
}

export function centreSummary(facilityId: string, staff: SummaryStaff[], courses: SummaryCourse[]): CentreSummary {
  const t = emptyTotals();
  for (const s of staff) if (s.facilityId === facilityId) addStaff(t, s, courses);
  return { facilityId, ...finish(t) };
}

/** One summary per facility that has staff in the list. */
export function centreSummaries(staff: SummaryStaff[], courses: SummaryCourse[]): CentreSummary[] {
  const ids = [...new Set(staff.map((s) => s.facilityId))];
  return ids.map((id) => centreSummary(id, staff, courses));
}

/** Region figures from staff plus a facility → region lookup. */
export function regionSummaries(
  staff: SummaryStaff[],
  facilityRegion: Record<string, string>,
  courses: SummaryCourse[]
): RegionSummary[] {
  const totals = new Map<string, { t: Totals; centres: Set<string> }>();
  for (const s of staff) {
    const regionId = facilityRegion[s.facilityId];
    if (!regionId) continue;
    const entry = totals.get(regionId) ?? { t: emptyTotals(), centres: new Set<string>() };
    entry.centres.add(s.facilityId);
    addStaff(entry.t, s, courses);
    totals.set(regionId, entry);
  }
  return [...totals.entries()]
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
    .map(([regionId, { t, centres }]) => ({ regionId, centres: centres.size, ...finish(t) }));
}
