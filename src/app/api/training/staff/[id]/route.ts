import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { staffScope } from "@/lib/scope";
import { audit, networkContext } from "@/lib/compliance/audit";
import { getProvider } from "@/lib/training/provider";
import { cleanOptional, firstIssue, isEditable, needsProviderRemoval, staffPatchSchema } from "../_lib/rules";

// Edit a staff member, or mark them as left. Leaving ends their programme
// membership with the training provider first; if that fails nothing changes.

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const g = await requireRole(["APPLICANT", "ADMIN"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const parsed = staffPatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json(firstIssue(parsed.error), { status: 400 });
  const d = parsed.data;

  const staff = await prisma.centreStaff.findFirst({
    where: { AND: [{ id: params.id }, staffScope(session)] },
    select: {
      id: true,
      facilityId: true,
      fullName: true,
      email: true,
      phone: true,
      position: true,
      startedAt: true,
      status: true,
      trainingState: true,
      externalId: true,
    },
  });
  if (!staff) return NextResponse.json({ error: "Staff member not found" }, { status: 404 });
  if (!isEditable(staff)) return NextResponse.json({ error: "This person has left the centre." }, { status: 409 });

  const email = cleanOptional(d.email, true);
  const phone = cleanOptional(d.phone);
  const startedAt = d.startDate ?? staff.startedAt;

  if (email && email !== staff.email?.toLowerCase()) {
    const dup = await prisma.centreStaff.findFirst({
      where: {
        facilityId: staff.facilityId,
        status: "ACTIVE",
        id: { not: staff.id },
        email: { equals: email, mode: "insensitive" },
      },
      select: { id: true },
    });
    if (dup) return NextResponse.json({ error: "Someone on this roster already has that email.", field: "email" }, { status: 409 });
  }

  const leaving = d.status === "LEFT";
  const endedAt = leaving ? d.endDate ?? new Date() : undefined;
  if (endedAt && endedAt.getTime() < startedAt.getTime()) {
    return NextResponse.json({ error: "End date cannot be before the start date.", field: "endDate" }, { status: 400 });
  }

  let trainingState: string | undefined;
  if (leaving && needsProviderRemoval(staff.trainingState)) {
    try {
      const result = await getProvider().remove({
        externalId: staff.externalId,
        fullName: staff.fullName,
        email: staff.email,
        trainingState: staff.trainingState,
      });
      if (!result.ok) {
        return NextResponse.json({ error: result.detail ?? "The training provider did not accept the removal." }, { status: 502 });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "The training provider is not available.";
      return NextResponse.json({ error: message }, { status: 503 });
    }
    trainingState = "REMOVED";
  }

  // Conditional on ACTIVE so two concurrent requests cannot both apply.
  const updated = await prisma.centreStaff.updateMany({
    where: { id: staff.id, status: "ACTIVE" },
    data: {
      fullName: d.fullName,
      email,
      phone,
      position: d.position,
      startedAt: d.startDate,
      ...(leaving ? { status: "LEFT", endedAt, trainingState } : {}),
    },
  });
  if (updated.count === 0) return NextResponse.json({ error: "This person has left the centre." }, { status: 409 });

  await audit({
    action: "WRITE",
    resourceType: "CentreStaff",
    resourceId: staff.id,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "PII",
    before: { status: staff.status, trainingState: staff.trainingState, position: staff.position },
    after: {
      status: leaving ? "LEFT" : staff.status,
      trainingState: trainingState ?? staff.trainingState,
      position: d.position ?? staff.position,
    },
    context: { operation: leaving ? "mark_left" : "edit", fields: Object.keys(d) },
    ...networkContext(req),
    frameworks: ["AUDIT"],
  });

  return NextResponse.json({ ok: true, id: staff.id, status: leaving ? "LEFT" : staff.status, trainingState: trainingState ?? staff.trainingState });
}
