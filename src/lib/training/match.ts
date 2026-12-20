import type { Prisma, PrismaClient } from "@prisma/client";
import type {
  EnrollmentRow,
  MatchedBy,
  RecordSource,
  SyncMode,
  TrainingState,
  UnmatchedEntry,
} from "./types";

// One matcher for every progress source (mock, Coursera CSV export, later the
// API). It matches ONLY on the opaque externalId. An email that equals a staff
// member's email is returned as a suggestion for the admin to confirm, never
// applied. Specialization rows never carry a progress figure.

/** "Course~abc" → "abc", "Specialization~x" → "x"; a bare id is unchanged. */
export function normaliseContentId(id: string): string {
  const trimmed = id.trim();
  const m = /^(course|specialization|s12n)~(.+)$/i.exec(trimmed);
  return m ? m[2].trim() : trimmed;
}

export interface StaffSnapshot {
  id: string;
  externalId: string;
  email: string | null;
  trainingState: TrainingState | string;
}

export interface CourseSnapshot {
  id: string;
  contentId: string;
  contentType: "COURSE" | "SPECIALIZATION" | string;
}

/** Record fields from one matched row (no source/matchedBy: the caller sets those). */
export interface MatchedRecord {
  staffId: string;
  courseId: string;
  overallProgress: number | null;
  isCompleted: boolean;
  completedAt: Date | null;
  lastActivityAt: Date | null;
}

export interface MatchResult {
  matched: MatchedRecord[];
  unmatched: UnmatchedEntry[];
}

const normEmail = (e: string | null | undefined) => (e ?? "").trim().toLowerCase();
const toDate = (ms: number | null | undefined) => (typeof ms === "number" && Number.isFinite(ms) ? new Date(ms) : null);

function clampProgress(p: number | null | undefined): number | null {
  if (typeof p !== "number" || !Number.isFinite(p)) return null;
  return Math.max(0, Math.min(100, Math.round(p)));
}

/** Map one enrollment row onto record fields for a known staff member and course. */
export function rowToRecord(row: EnrollmentRow, staffId: string, course: CourseSnapshot): MatchedRecord {
  const isSpec = course.contentType === "SPECIALIZATION" || row.contentType === "Specialization";
  const progress = isSpec ? null : row.isCompleted ? 100 : clampProgress(row.overallProgress) ?? 0;
  return {
    staffId,
    courseId: course.id,
    overallProgress: progress,
    isCompleted: !!row.isCompleted,
    completedAt: row.isCompleted ? toDate(row.completedAt) : null,
    lastActivityAt: toDate(row.lastActivityAt),
  };
}

export function matchRows(rows: EnrollmentRow[], staff: StaffSnapshot[], courses: CourseSnapshot[]): MatchResult {
  const byExternalId = new Map(staff.map((s) => [s.externalId, s]));
  const byEmail = new Map<string, StaffSnapshot[]>();
  for (const s of staff) {
    const e = normEmail(s.email);
    if (!e) continue;
    byEmail.set(e, [...(byEmail.get(e) ?? []), s]);
  }
  const byContent = new Map(courses.map((c) => [normaliseContentId(c.contentId), c]));

  // Keyed on (staff, course) so a repeated row replaces the earlier one.
  const matched = new Map<string, MatchedRecord>();
  const unmatched: UnmatchedEntry[] = [];

  for (const raw of rows) {
    const row: EnrollmentRow = { ...raw, contentId: normaliseContentId(raw.contentId) };
    const person = row.externalId ? byExternalId.get(row.externalId.trim()) : undefined;
    if (!person) {
      const candidates = byEmail.get(normEmail(row.email)) ?? [];
      unmatched.push({
        row,
        reason: "UNKNOWN_EXTERNAL_ID",
        // Suggest only when exactly one staff member has that email.
        ...(candidates.length === 1 ? { suggestion: { staffId: candidates[0].id, by: "EMAIL" as const } } : {}),
      });
      continue;
    }
    const course = byContent.get(row.contentId);
    if (!course) {
      unmatched.push({ row, reason: "UNKNOWN_CONTENT" });
      continue;
    }
    matched.set(`${person.id}|${course.id}`, rowToRecord(row, person.id, course));
  }

  return { matched: [...matched.values()], unmatched };
}

export interface ExistingRecord {
  overallProgress: number | null;
  isCompleted: boolean;
  completedAt: Date | null;
  lastActivityAt: Date | null;
  source: string;
  matchedBy: string;
}

/**
 * Fields to write for one matched row, given any existing record. Progress
 * never goes backwards, a completion is never undone, and a MANUAL record
 * keeps its source, verify link and officer confirmation.
 */
export function mergeRecord(
  existing: ExistingRecord | null,
  incoming: MatchedRecord,
  source: RecordSource,
  matchedBy: MatchedBy = "EXTERNAL_ID"
): {
  overallProgress: number | null;
  isCompleted: boolean;
  completedAt: Date | null;
  lastActivityAt: Date | null;
  source: string;
  matchedBy: string;
} {
  if (!existing) return { ...withoutKeys(incoming), source, matchedBy };
  const isCompleted = existing.isCompleted || incoming.isCompleted;
  const overallProgress =
    incoming.overallProgress === null
      ? null
      : isCompleted
        ? 100
        : Math.max(existing.overallProgress ?? 0, incoming.overallProgress);
  const lastActivityAt =
    existing.lastActivityAt && incoming.lastActivityAt
      ? new Date(Math.max(existing.lastActivityAt.getTime(), incoming.lastActivityAt.getTime()))
      : incoming.lastActivityAt ?? existing.lastActivityAt;
  const keepManual = existing.source === "MANUAL";
  return {
    overallProgress,
    isCompleted,
    completedAt: isCompleted ? existing.completedAt ?? incoming.completedAt : null,
    lastActivityAt,
    source: keepManual ? existing.source : source,
    matchedBy: keepManual ? existing.matchedBy : matchedBy,
  };
}

function withoutKeys(r: MatchedRecord) {
  const { staffId: _s, courseId: _c, ...rest } = r;
  return rest;
}

export interface SyncPlan {
  matched: MatchedRecord[];
  unmatched: UnmatchedEntry[];
  /** INVITED staff who now appear in the report: they become MEMBER. */
  promote: string[];
  rowsRead: number;
  rowsMatched: number;
  rowsUnmatched: number;
}

/** Pure part of a sync: what applySync will write. */
export function planSync(rows: EnrollmentRow[], staff: StaffSnapshot[], courses: CourseSnapshot[]): SyncPlan {
  const { matched, unmatched } = matchRows(rows, staff, courses);
  const invited = new Set(staff.filter((s) => s.trainingState === "INVITED").map((s) => s.id));
  const promote = [...new Set(matched.map((m) => m.staffId))].filter((id) => invited.has(id));
  return {
    matched,
    unmatched,
    promote,
    rowsRead: rows.length,
    rowsMatched: rows.length - unmatched.length,
    rowsUnmatched: unmatched.length,
  };
}

export interface SyncResult {
  runId: string;
  rowsRead: number;
  rowsMatched: number;
  rowsUnmatched: number;
  unmatched: UnmatchedEntry[];
  promoted: number;
}

const SOURCE_FOR_MODE: Record<SyncMode, RecordSource> = { MOCK: "MOCK", CSV: "CSV", API: "API" };

/**
 * Match rows and write them in one transaction: upsert TrainingRecord on
 * (staffId, courseId), move matched INVITED staff to MEMBER, and record a
 * TrainingSyncRun with counts and the unmatched rows. A failure is recorded
 * as a TrainingSyncRun with `error` and then rethrown.
 */
export async function applySync(prisma: PrismaClient, mode: SyncMode, rows: EnrollmentRow[]): Promise<SyncResult> {
  const startedAt = new Date();
  try {
    return await prisma.$transaction(async (tx) => {
      const [staff, courses] = await Promise.all([
        tx.centreStaff.findMany({ select: { id: true, externalId: true, email: true, trainingState: true } }),
        tx.trainingCourse.findMany({ select: { id: true, contentId: true, contentType: true } }),
      ]);
      const plan = planSync(rows, staff, courses);
      const source = SOURCE_FOR_MODE[mode];

      const existing = plan.matched.length
        ? await tx.trainingRecord.findMany({
            where: { OR: plan.matched.map((m) => ({ staffId: m.staffId, courseId: m.courseId })) },
          })
        : [];
      const existingByKey = new Map(existing.map((r) => [`${r.staffId}|${r.courseId}`, r]));

      for (const m of plan.matched) {
        const data = mergeRecord(existingByKey.get(`${m.staffId}|${m.courseId}`) ?? null, m, source);
        await tx.trainingRecord.upsert({
          where: { staffId_courseId: { staffId: m.staffId, courseId: m.courseId } },
          create: { staffId: m.staffId, courseId: m.courseId, ...data },
          update: data,
        });
      }

      if (plan.promote.length) {
        await tx.centreStaff.updateMany({
          where: { id: { in: plan.promote }, trainingState: "INVITED" },
          data: { trainingState: "MEMBER" },
        });
      }

      const run = await tx.trainingSyncRun.create({
        data: {
          mode,
          startedAt,
          finishedAt: new Date(),
          rowsRead: plan.rowsRead,
          rowsMatched: plan.rowsMatched,
          rowsUnmatched: plan.rowsUnmatched,
          ...(plan.unmatched.length ? { unmatched: plan.unmatched as unknown as Prisma.InputJsonValue } : {}),
        },
      });

      return {
        runId: run.id,
        rowsRead: plan.rowsRead,
        rowsMatched: plan.rowsMatched,
        rowsUnmatched: plan.rowsUnmatched,
        unmatched: plan.unmatched,
        promoted: plan.promote.length,
      };
    }, { timeout: 60_000, maxWait: 10_000 }); // a full Coursera report can hold thousands of rows
  } catch (e) {
    await prisma.trainingSyncRun.create({
      data: {
        mode,
        startedAt,
        finishedAt: new Date(),
        rowsRead: rows.length,
        error: e instanceof Error ? e.message.slice(0, 500) : "Sync failed",
      },
    });
    throw e;
  }
}
