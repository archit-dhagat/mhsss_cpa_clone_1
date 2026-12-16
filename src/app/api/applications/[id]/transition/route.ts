import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { APP_STATUS_LABEL, canTransition, isAppStatus, isEndpointOnlyTransition, type AppStatus } from "@/lib/statuses";
import { canAccessRegion } from "@/lib/scope";
import { applyStatusSideEffects, openExternalChecks } from "@/lib/licensing";
import { audit, networkContext } from "@/lib/compliance/audit";

const Schema = z.object({
  toStatus: z.string(),
  note: z.string().optional(),
  claimAsReviewer: z.boolean().optional(),
});

// Generic status change by a CPA licensing officer (own region) or admin.
// Transitions that create records (submit, schedule assessment, record
// assessment outcome, issue licence) are refused here — they have their
// own endpoints.
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const g = await requireRole(["REGULATOR", "ADMIN"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success || !isAppStatus(parsed.data.toStatus)) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }
  const to: AppStatus = parsed.data.toStatus;
  const note = parsed.data.note?.trim() || undefined;
  if ((to === "REVOKED" || to === "REFUSED" || to === "DOCS_REQUESTED") && !note) {
    return NextResponse.json({ error: "A reason is required" }, { status: 400 });
  }

  const app = await prisma.application.findUnique({
    where: { id: params.id },
    include: { externalChecks: true },
  });
  if (!app || !canAccessRegion(session, app.regionId)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const from = app.status as AppStatus;
  if (!canTransition(from, to)) {
    return NextResponse.json(
      { error: `Cannot move from ${APP_STATUS_LABEL[from] ?? from} to ${APP_STATUS_LABEL[to]}` },
      { status: 400 }
    );
  }
  if (isEndpointOnlyTransition(from, to)) {
    const where =
      to === "LICENSED" || to === "PROVISIONAL"
        ? "POST /api/applications/[id]/issue"
        : to === "ASSESSMENT_SCHEDULED"
        ? "POST /api/applications/[id]/inspect"
        : to === "SUBMITTED"
        ? "POST /api/applications/[id]/submit"
        : "POST /api/inspections/[id]";
    return NextResponse.json({ error: `${from} → ${to} must go through ${where}` }, { status: 400 });
  }
  if (to === "REGISTERED") {
    const checks = app.externalChecks;
    const allPassed = checks.length > 0 && checks.every((c) => c.status === "PASSED");
    if (!allPassed) {
      return NextResponse.json(
        { error: "All external checks (Fire Service, public health) must pass before registration" },
        { status: 400 }
      );
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.application.update({
      where: { id: app.id },
      data: {
        status: to,
        ...(parsed.data.claimAsReviewer && !app.reviewerId ? { reviewerId: session.userId } : {}),
        ...(to === "REFUSED" || to === "REVOKED" ? { decidedAt: new Date() } : {}),
        ...(to === "DOCS_REQUESTED" ? { reviewerNotes: note } : {}),
        events: {
          create: {
            eventType: "STATUS_CHANGE",
            fromStatus: from,
            toStatus: to,
            note,
            actorId: session.userId,
          },
        },
      },
    });
    if (to === "EXTERNAL_CHECKS") await openExternalChecks(tx, app.id);
    await applyStatusSideEffects(tx, app.id, to);
  });

  await audit({
    action: "DECISION",
    resourceType: "Application",
    resourceId: app.id,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "PII",
    before: { status: from },
    after: { status: to },
    context: { note: note ?? null },
    ...networkContext(req),
    frameworks: ["NIST_AU-2", "SOC2_CC7.2", "SOX_404_ITGC"],
  });

  return NextResponse.json({ ok: true });
}
