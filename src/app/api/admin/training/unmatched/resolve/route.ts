import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { mergeRecord, normaliseContentId, rowToRecord } from "@/lib/training/match";
import type { RecordSource } from "@/lib/training/types";
import { audit, networkContext } from "@/lib/compliance/audit";
import { entryFingerprint, parseUnmatched, withoutFingerprint } from "@/app/admin/training/_lib/unmatched";

export const dynamic = "force-dynamic";

const Body = z.object({
  runId: z.string().trim().min(1).max(64),
  index: z.number().int().min(0).max(100_000),
  fingerprint: z.string().max(1000),
  action: z.enum(["confirm", "dismiss"]),
});

class Refusal extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

const SOURCE_FOR_MODE: Record<string, RecordSource> = { MOCK: "MOCK", CSV: "CSV", API: "API" };

// Confirm the suggested email match for an unmatched row (writes the
// training record) or dismiss the row. Either way the row leaves the list,
// in every run that holds it.
export async function POST(req: NextRequest) {
  const g = await requireRole(["ADMIN"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const { runId, index, fingerprint, action } = parsed.data;

  try {
    const outcome = await prisma.$transaction(async (tx) => {
      const run = await tx.trainingSyncRun.findUnique({ where: { id: runId }, select: { id: true, mode: true, unmatched: true } });
      const stored = run && Array.isArray(run.unmatched) ? run.unmatched : [];
      const [entry] = parseUnmatched([stored[index]]);
      if (!run || !entry || entryFingerprint(entry) !== fingerprint) {
        throw new Refusal("This row has already been resolved. Refresh the page.", 409);
      }

      let record: { id: string; staffId: string; courseId: string; verified: boolean } | null = null;
      if (action === "confirm") {
        if (entry.reason !== "UNKNOWN_EXTERNAL_ID" || !entry.suggestion) {
          throw new Refusal("This row has no suggested match to confirm.", 409);
        }
        const staff = await tx.centreStaff.findUnique({ where: { id: entry.suggestion.staffId }, select: { id: true } });
        if (!staff) throw new Refusal("The suggested staff member no longer exists.", 409);
        const course = await tx.trainingCourse.findUnique({
          where: { contentId: normaliseContentId(entry.row.contentId) },
          select: { id: true, contentId: true, contentType: true },
        });
        if (!course) throw new Refusal("The course in this row is not in the course list.", 409);

        const incoming = rowToRecord(entry.row, staff.id, course);
        const existing = await tx.trainingRecord.findUnique({
          where: { staffId_courseId: { staffId: staff.id, courseId: course.id } },
        });
        const data = mergeRecord(existing, incoming, SOURCE_FOR_MODE[run.mode] ?? "CSV", "EMAIL_CONFIRMED");
        // A certificate the centre entered stays MANUAL and still needs an
        // officer's check: confirming the email match must not verify it.
        const keepsManual = data.source === "MANUAL";
        const saved = await tx.trainingRecord.upsert({
          where: { staffId_courseId: { staffId: staff.id, courseId: course.id } },
          create: { staffId: staff.id, courseId: course.id, ...data, verifiedById: session.userId },
          update: keepsManual ? data : { ...data, verifiedById: session.userId },
          select: { id: true, staffId: true, courseId: true, verifiedById: true },
        });
        record = { id: saved.id, staffId: saved.staffId, courseId: saved.courseId, verified: !!saved.verifiedById };
      }

      const runs = await tx.trainingSyncRun.findMany({
        where: { unmatched: { not: Prisma.DbNull } },
        select: { id: true, unmatched: true },
      });
      let removed = 0;
      for (const r of runs) {
        const { next, removed: n } = withoutFingerprint(r.unmatched, fingerprint);
        if (n === 0) continue;
        removed += n;
        await tx.trainingSyncRun.update({
          where: { id: r.id },
          data: { unmatched: next.length ? (next as Prisma.InputJsonValue) : Prisma.DbNull },
        });
      }
      return { record, removed, contentId: entry.row.contentId, reason: entry.reason };
    });

    await audit({
      action: "WRITE",
      resourceType: outcome.record ? "TrainingRecord" : "TrainingSyncRun",
      resourceId: outcome.record?.id ?? runId,
      actorId: session.userId,
      actorEmail: session.email,
      actorRole: session.role,
      classification: "PII",
      after: {
        resolution: action === "confirm" ? "EMAIL_MATCH_CONFIRMED" : "DISMISSED",
        runId,
        contentId: outcome.contentId,
        reason: outcome.reason,
        rowsRemoved: outcome.removed,
        ...(outcome.record ? { staffId: outcome.record.staffId, courseId: outcome.record.courseId, matchedBy: "EMAIL_CONFIRMED" } : {}),
      },
      ...networkContext(req),
      frameworks: ["NIST_AU-2"],
    });
    return NextResponse.json({ ok: true, action, recordId: outcome.record?.id ?? null, removed: outcome.removed });
  } catch (e) {
    if (e instanceof Refusal) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
