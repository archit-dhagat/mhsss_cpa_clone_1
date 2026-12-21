import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { canActOnInspection } from "@/lib/scope";
import { applyStatusSideEffects } from "@/lib/licensing";
import type { AppStatus } from "@/lib/statuses";
import { OUTCOME_LABEL } from "@/lib/standards";
import { audit, networkContext } from "@/lib/compliance/audit";
import { canRecordOutcome } from "@/lib/assessment-areas";

const Schema = z.object({
  outcome: z.enum(["PASSED", "PASSED_WITH_DEFICIENCIES", "FAILED"]),
  note: z.string().max(2000).optional(),
});

// Assessment outcome → application status:
//   PASSED                   → ASSESSMENT_COMPLETE (licence may be issued)
//   PASSED_WITH_DEFICIENCIES → COMPLIANCE_NOTICE   (correct, re-assess or provisional)
//   FAILED                   → REFUSED             (never licensable)
const NEXT: Record<z.infer<typeof Schema>["outcome"], AppStatus> = {
  PASSED: "ASSESSMENT_COMPLETE",
  PASSED_WITH_DEFICIENCIES: "COMPLIANCE_NOTICE",
  FAILED: "REFUSED",
};

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const g = await requireRole(["INSPECTOR", "REGULATOR", "ADMIN"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const insp = await prisma.inspection.findUnique({
    where: { id: params.id },
    include: { application: true, areaMarks: { select: { areaCode: true } } },
  });
  if (!insp || !canActOnInspection(session, insp)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (insp.completedAt) {
    return NextResponse.json({ error: "Assessment already recorded" }, { status: 400 });
  }
  if (insp.application.status !== "ASSESSMENT_SCHEDULED") {
    return NextResponse.json({ error: "Application is not awaiting an assessment" }, { status: 400 });
  }

  const outcome = parsed.data.outcome;
  // PASSED needs every Minimum Standards area marked satisfactory (findings allowed).
  const areaError = canRecordOutcome(outcome, insp.areaMarks);
  if (areaError) return NextResponse.json({ error: areaError }, { status: 400 });
  const next = NEXT[outcome];
  const now = new Date();

  await prisma.$transaction(async (tx) => {
    await tx.inspection.update({
      where: { id: insp.id },
      data: { completedAt: now, outcome, notes: parsed.data.note?.trim() || null, recordedById: session.userId },
    });
    await tx.application.update({
      where: { id: insp.application.id },
      data: {
        status: next,
        ...(next === "REFUSED" ? { decidedAt: now } : {}),
        events: {
          create: {
            eventType: "INSPECTION_COMPLETED",
            fromStatus: insp.application.status,
            toStatus: next,
            actorId: session.userId,
            note:
              `Assessment outcome: ${OUTCOME_LABEL[outcome].toLowerCase()}` +
              (parsed.data.note?.trim() ? `. ${parsed.data.note.trim()}` : ""),
          },
        },
      },
    });
    await applyStatusSideEffects(tx, insp.application.id, next);
  });

  await audit({
    action: "DECISION",
    resourceType: "Inspection",
    resourceId: insp.id,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "INTERNAL",
    before: { status: insp.application.status },
    after: { status: next, outcome },
    context: { applicationId: insp.application.id },
    ...networkContext(req),
    frameworks: ["AUDIT"],
  });

  return NextResponse.json({ ok: true, status: next });
}
