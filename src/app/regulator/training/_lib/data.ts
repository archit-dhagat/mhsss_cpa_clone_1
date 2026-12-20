import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { staffScope } from "@/lib/scope";
import type { SessionPayload } from "@/lib/session";

// Server-side queries shared by the officer training pages and the export.
// Every query is region scoped through staffScope (staff → facility).

type ScopeSession = Pick<SessionPayload, "role" | "userId" | "regionIds">;

/** Only CPA officers and admins use the workforce training console. */
export const TRAINING_OFFICER_ROLES = ["REGULATOR", "ADMIN"] as const;

export const RECORD_SUMMARY_SELECT = {
  id: true,
  courseId: true,
  overallProgress: true,
  isCompleted: true,
  source: true,
  matchedBy: true,
  verifiedById: true,
  lastActivityAt: true,
} satisfies Prisma.TrainingRecordSelect;

export function trainingCourses() {
  return prisma.trainingCourse.findMany({
    orderBy: [{ contentType: "asc" }, { title: "asc" }],
    select: { id: true, title: true, contentType: true, recommended: true, positions: true, url: true },
  });
}

/**
 * Records awaiting an officer: a provider-entered certificate (MANUAL) or an
 * email match not yet confirmed, for ACTIVE staff in scope.
 */
export function toVerifyWhere(s: ScopeSession): Prisma.TrainingRecordWhereInput {
  return {
    verifiedById: null,
    OR: [{ source: "MANUAL" }, { matchedBy: "EMAIL_CONFIRMED" }],
    staff: { AND: [staffScope(s), { status: "ACTIVE" }] },
  };
}

/** True when the URL is an absolute http(s) link (safe to render as <a href>). */
export function safeHttpUrl(u: string | null | undefined): string | null {
  if (!u) return null;
  try {
    const url = new URL(u);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}
