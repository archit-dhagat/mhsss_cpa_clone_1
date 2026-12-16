import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { staffCaseGuard } from "@/lib/adoption";
import { audit, networkContext } from "@/lib/compliance/audit";

const Schema = z.object({
  decision: z.enum(["APPROVE", "DEFER", "REJECT"]),
  reason: z.string().trim().max(2000).optional(),
  meetingDate: z.string().refine((v) => !Number.isNaN(Date.parse(v)), "Invalid date"),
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
          create: { eventType: "BOARD_DECISION", fromStatus: app.status, toStatus: to, note: reason || null, actorId: session.userId },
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
    ...networkContext(req),
    frameworks: ["NIST_AU-2"],
  });
  return NextResponse.json({ ok: true });
}
