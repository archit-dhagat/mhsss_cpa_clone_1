import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { caseClearanceFlags, staffCaseGuard } from "@/lib/adoption";
import { clearanceAckNote, needsClearanceAck } from "@/lib/adoption-clearance";
import { canTransitionCase, isAdoptionStatus, isEndpointOnly, type AdoptionStatus } from "@/lib/adoption-statuses";
import { audit, networkContext } from "@/lib/compliance/audit";

const Schema = z.object({
  toStatus: z.string().max(40),
  note: z.string().trim().max(1000).optional(),
  clearanceReviewed: z.boolean().optional(),
});

// Generic status change by a CPA officer (own region) or admin. Board
// decisions and court orders have their own endpoints.
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const g = await staffCaseGuard(params.id);
  if (!g.ok) return g.response;
  const { session, app } = g;

  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success || !isAdoptionStatus(parsed.data.toStatus)) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }
  const from = app.status as AdoptionStatus;
  const to: AdoptionStatus = parsed.data.toStatus;
  if (!canTransitionCase(app.type, from, to)) {
    return NextResponse.json({ error: "That step is not allowed from the current stage" }, { status: 400 });
  }
  if (isEndpointOnly(app.type, from, to)) {
    return NextResponse.json({ error: "Record the Board decision or court order instead" }, { status: 400 });
  }
  const needsHomeStudy = (app.type === "FOSTER" && from === "ASSESSMENT" && to === "APPROVED") || to === "BOARD_REVIEW";
  if (needsHomeStudy && app.homeStudies.length === 0) {
    return NextResponse.json({ error: "Record the home study first" }, { status: 400 });
  }
  // A reason is needed to refuse or close early; closing after the order is routine.
  if ((to === "REJECTED" || (to === "CLOSED" && from !== "ORDER_GRANTED")) && !parsed.data.note) {
    return NextResponse.json({ error: "Give a reason" }, { status: 400 });
  }
  // Police clearance: warn, not block (blocking is a CPA policy decision not
  // yet confirmed). Approving with an open flag needs an explicit acknowledgement.
  const flags = needsClearanceAck(to) ? await caseClearanceFlags(app.id, app.applicantUserId) : [];
  if (flags.length && parsed.data.clearanceReviewed !== true) {
    return NextResponse.json({ error: "Confirm you have reviewed the police clearance" }, { status: 400 });
  }
  const note = flags.length ? [clearanceAckNote(flags), parsed.data.note].filter(Boolean).join("\n") : parsed.data.note;

  await prisma.adoptionApplication.update({
    where: { id: app.id },
    data: {
      status: to,
      ...(from === "SUBMITTED" && !app.assignedOfficerId ? { assignedOfficerId: session.userId } : {}),
      ...(["APPROVED", "REJECTED", "APPROVED_CARER"].includes(to) ? { decidedAt: new Date() } : {}),
      events: {
        create: { eventType: "STATUS_CHANGE", fromStatus: from, toStatus: to, note, actorId: session.userId },
      },
    },
  });

  await audit({
    action: "DECISION",
    resourceType: "AdoptionApplication",
    resourceId: app.id,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "PII",
    before: { status: from },
    after: { status: to },
    ...(flags.length
      ? { context: { clearanceAcknowledged: flags.map((f) => ({ checkId: f.checkId, stage: f.stage, basis: f.basis })) } }
      : {}),
    ...networkContext(req),
    frameworks: ["NIST_AU-2"],
  });
  return NextResponse.json({ ok: true });
}
