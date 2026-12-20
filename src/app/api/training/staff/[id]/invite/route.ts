import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { staffScope } from "@/lib/scope";
import { audit, networkContext } from "@/lib/compliance/audit";
import { getProvider } from "@/lib/training/provider";
import { firstIssue, inviteBlockReason, inviteSchema } from "../../_lib/rules";

// Invite a staff member to the training programme. The owner confirms the
// person's consent; the provider receives the name, email and the opaque
// external id only (never an e-ID or national ID).

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const g = await requireRole(["APPLICANT", "ADMIN"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const parsed = inviteSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const issue = firstIssue(parsed.error);
    return NextResponse.json(
      { error: issue.field === "consent" ? "Confirm the staff member's consent." : issue.error, field: issue.field },
      { status: 400 }
    );
  }

  const staff = await prisma.centreStaff.findFirst({
    where: { AND: [{ id: params.id }, staffScope(session)] },
    select: {
      id: true,
      fullName: true,
      email: true,
      status: true,
      trainingState: true,
      externalId: true,
      facility: { select: { status: true } },
    },
  });
  if (!staff) return NextResponse.json({ error: "Staff member not found" }, { status: 404 });

  const blocked = inviteBlockReason(staff);
  if (blocked) return NextResponse.json({ error: blocked }, { status: 409 });
  if (staff.facility.status !== "ACTIVE") {
    return NextResponse.json({ error: "Invites are only for staff of an active centre." }, { status: 409 });
  }

  let state: string;
  try {
    const result = await getProvider().invite({
      externalId: staff.externalId,
      fullName: staff.fullName,
      email: staff.email,
      trainingState: staff.trainingState,
    });
    if (!result.ok) {
      return NextResponse.json({ error: result.detail ?? "The training provider did not accept the invite." }, { status: 502 });
    }
    state = result.state === "MEMBER" ? "MEMBER" : "INVITED";
  } catch (err) {
    const message = err instanceof Error ? err.message : "The training provider is not available.";
    return NextResponse.json({ error: message }, { status: 503 });
  }

  const now = new Date();
  const outcome = await prisma.$transaction(async (tx) => {
    const consent = await tx.consentRecord.create({
      data: {
        subjectId: staff.id,
        purpose: "training_provider_invite",
        granted: true,
        grantedAt: now,
        legalBasis: "CONSENT",
        notes: `Confirmed by ${session.role} ${session.userId}`,
      },
      select: { id: true },
    });
    // Conditional so a double submit cannot record two invites.
    const updated = await tx.centreStaff.updateMany({
      where: { id: staff.id, status: "ACTIVE", trainingState: { in: ["NOT_INVITED", "REMOVED"] } },
      data: { trainingState: state, invitedAt: now, consentRecordId: consent.id },
    });
    if (updated.count === 0) throw new Error("ALREADY_INVITED");
    return consent.id;
  }).catch((err: unknown) => (err instanceof Error && err.message === "ALREADY_INVITED" ? null : Promise.reject(err)));

  if (!outcome) return NextResponse.json({ error: "Already invited." }, { status: 409 });

  await audit({
    action: "WRITE",
    resourceType: "CentreStaff",
    resourceId: staff.id,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "PII",
    before: { trainingState: staff.trainingState },
    after: { trainingState: state, consentRecordId: outcome },
    context: { operation: "invite", sentToProvider: ["fullName", "email", "externalId"] },
    ...networkContext(req),
    frameworks: ["AUDIT", "CONSENT"],
  });

  return NextResponse.json({ ok: true, id: staff.id, trainingState: state });
}
