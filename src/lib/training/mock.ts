import type { EnrollmentRow, TrainingState } from "./types";
import type { ProviderStaff, TrainingProvider } from "./provider";

// Deterministic demo provider standing in for Coursera. No randomness: each
// sync moves progress forward by a fixed step, so repeated demos behave the
// same. Invites succeed instantly.
//
// Rules for each sync, per INVITED or MEMBER staff member:
//   - every course already started moves up by MOCK_STEP (capped at 100;
//     completed at 100); completed courses are reported unchanged;
//   - if no course is in progress, the next recommended course not yet
//     started (by contentId order) starts at MOCK_STEP;
//   - an existing specialization row is reported, completed once every
//     recommended course is completed; specializations never get a figure.

export const MOCK_STEP = 25;

export interface MockCourse {
  contentId: string;
  contentType: "COURSE" | "SPECIALIZATION" | string;
  recommended: boolean;
}

export interface MockRecord {
  contentId: string;
  overallProgress: number | null;
  isCompleted: boolean;
  completedAt: number | null; // epoch ms
}

export interface MockStaff {
  externalId: string;
  trainingState: TrainingState | string;
  status: string; // ACTIVE | LEFT
  records: MockRecord[];
}

/** Pure: the rows the mock provider reports for this snapshot at time `now` (epoch ms). */
export function mockProgressRows(staff: MockStaff[], courses: MockCourse[], now: number): EnrollmentRow[] {
  const courseList = courses
    .filter((c) => c.contentType === "COURSE")
    .sort((a, b) => a.contentId.localeCompare(b.contentId));
  const recommendedCourses = courseList.filter((c) => c.recommended);
  const isSpec = new Set(courses.filter((c) => c.contentType === "SPECIALIZATION").map((c) => c.contentId));
  const rows: EnrollmentRow[] = [];

  const ordered = [...staff].sort((a, b) => a.externalId.localeCompare(b.externalId));
  for (const s of ordered) {
    if (s.status !== "ACTIVE") continue;
    if (s.trainingState !== "INVITED" && s.trainingState !== "MEMBER") continue;

    const byContent = new Map(s.records.map((r) => [r.contentId, r]));
    const progress = new Map<string, { p: number; done: boolean; completedAt: number | null }>();

    let inProgress = false;
    for (const c of courseList) {
      const r = byContent.get(c.contentId);
      if (!r) continue;
      if (r.isCompleted) {
        progress.set(c.contentId, { p: 100, done: true, completedAt: r.completedAt ?? now });
        continue;
      }
      const p = Math.min(100, (r.overallProgress ?? 0) + MOCK_STEP);
      progress.set(c.contentId, { p, done: p >= 100, completedAt: p >= 100 ? now : null });
      inProgress = true;
    }
    if (!inProgress) {
      const next = recommendedCourses.find((c) => !byContent.has(c.contentId));
      if (next) progress.set(next.contentId, { p: MOCK_STEP, done: MOCK_STEP >= 100, completedAt: null });
    }

    for (const [contentId, v] of progress) {
      rows.push({
        externalId: s.externalId,
        contentId,
        contentType: "Course",
        overallProgress: v.p,
        isCompleted: v.done,
        completedAt: v.done ? v.completedAt : null,
        lastActivityAt: byContent.get(contentId)?.isCompleted ? undefined : now,
      });
    }

    const allDone = recommendedCourses.length > 0 && recommendedCourses.every((c) => progress.get(c.contentId)?.done);
    for (const r of s.records) {
      if (!isSpec.has(r.contentId)) continue;
      const done = r.isCompleted || allDone;
      rows.push({
        externalId: s.externalId,
        contentId: r.contentId,
        contentType: "Specialization",
        overallProgress: null,
        isCompleted: done,
        completedAt: done ? r.completedAt ?? now : null,
      });
    }
  }
  return rows;
}

export function mockInviteState(current: TrainingState | string): TrainingState {
  return current === "MEMBER" ? "MEMBER" : "INVITED";
}

export function createMockProvider(): TrainingProvider {
  return {
    name: "mock",
    async invite(staff: ProviderStaff) {
      return { ok: true, state: mockInviteState(staff.trainingState) };
    },
    async remove() {
      return { ok: true, state: "REMOVED" as const };
    },
    async fetchProgress() {
      // Imported lazily so the pure functions above stay usable without a database.
      const { prisma } = await import("@/lib/db");
      const [staff, courses] = await Promise.all([
        prisma.centreStaff.findMany({
          where: { status: "ACTIVE", trainingState: { in: ["INVITED", "MEMBER"] } },
          select: {
            externalId: true,
            trainingState: true,
            status: true,
            records: {
              select: {
                overallProgress: true,
                isCompleted: true,
                completedAt: true,
                course: { select: { contentId: true } },
              },
            },
          },
        }),
        prisma.trainingCourse.findMany({ select: { contentId: true, contentType: true, recommended: true } }),
      ]);
      const snapshot: MockStaff[] = staff.map((s) => ({
        externalId: s.externalId,
        trainingState: s.trainingState,
        status: s.status,
        records: s.records.map((r) => ({
          contentId: r.course.contentId,
          overallProgress: r.overallProgress,
          isCompleted: r.isCompleted,
          completedAt: r.completedAt ? r.completedAt.getTime() : null,
        })),
      }));
      return mockProgressRows(snapshot, courses, Date.now());
    },
    async status() {
      return { connected: true, mode: "mock", detail: "Demo provider: no Coursera connection is used." };
    },
  };
}
