import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { caseClearanceFlags, staffCaseGuard } from "@/lib/adoption";
import { clearanceAckNote } from "@/lib/adoption-clearance";
import { audit, networkContext } from "@/lib/compliance/audit";

const Schema = z.object({
  decision: z.enum(["APPROVE", "DEFER", "REJECT"]),
  reason: z.string().trim().max(2000).optional(),
  meetingDate: z.string().refine((v) => !Number.isNaN(Date.parse(v)), "Invalid date"),
  clearanceReviewed: z.boolean().optional(),
});

const TO = { APPROVE: "APPROVED", DEFER: "DEFERRED", REJECT: "REJECTED" } as const;

// Record the Adoption Board's decision. ASSUMPTION (to confirm with CPA):
// a CPA officer records it on the Board's behalf; there is no separate
// Board login in this demo.
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const g = await staffCaseGuard(params.id);
  if (!g.ok) return g.response;
  const { session, app } = g;
  if (app.type !== "ADOPTION" || app.status !== "BOARD_REVIEW") {
    return NextResponse.json({ error: "The case is not with the Board" }, { status: 400 });
  }
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please check the form" }, { status: 400 });
  const { decision, reason, meetingDate } = parsed.data;
  if (decision !== "APPROVE" && !reason) {
    return NextResponse.json({ error: "Give the Board's reason" }, { status: 400 });
  }
  const to = TO[decision];
  // Police clearance: warn, not block (CPA policy not yet confirmed).
  const flags = decision === "APPROVE" ? await caseClearanceFlags(app.id, app.applicantUserId) : [];
  if (flags.length && parsed.data.clearanceReviewed !== true) {
    return NextResponse.json({ error: "Confirm you have reviewed the police clearance" }, { status: 400 });
  }
  const eventNote = flags.length ? [clearanceAckNote(flags), reason].filter(Boolean).join("\n") : reason || null;

  await prisma.$transaction([
    prisma.adoptionBoardDecision.create({
      data: { applicationId: app.id, decision, reason: reason || null, meetingDate: new Date(meetingDate), recordedById: session.userId },
    }),
    prisma.adoptionApplication.update({
      where: { id: app.id },
      data: {
        status: to,
        ...(to !== "DEFERRED" ? { decidedAt: new Date() } : {}),
        events: {
          create: { eventType: "BOARD_DECISION", fromStatus: app.status, toStatus: to, note: eventNote, actorId: session.userId },
        },
      },
    }),
  ]);
  await audit({
    action: "DECISION",
    resourceType: "AdoptionBoardDecision",
    resourceId: app.id,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "PII",
    before: { status: app.status },
    after: { status: to, decision },
    ...(flags.length
      ? { context: { clearanceAcknowledged: flags.map((f) => ({ checkId: f.checkId, stage: f.stage, basis: f.basis })) } }
      : {}),
    ...networkContext(req),
    frameworks: ["NIST_AU-2"],
  });
  return NextResponse.json({ ok: true });
}
