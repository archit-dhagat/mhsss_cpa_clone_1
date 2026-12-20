import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { staffScope } from "@/lib/scope";
import { audit, networkContext } from "@/lib/compliance/audit";

const Params = z.object({ id: z.string().trim().min(1).max(64) });

// An officer confirms a provider-entered certificate (or a pending email
// match). Region scoped through the staff member's centre: out of scope is 404.
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const g = await requireRole(["REGULATOR", "ADMIN"]);
  if (!g.ok) return g.response;
  const session = g.session;
  const p = Params.safeParse(params);
  if (!p.success) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const record = await prisma.trainingRecord.findFirst({
    where: { id: p.data.id, staff: staffScope(session) },
    select: {
      id: true,
      source: true,
      matchedBy: true,
      verifiedById: true,
      staffId: true,
      courseId: true,
      staff: { select: { facilityId: true } },
    },
  });
  if (!record) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const verifiable = record.source === "MANUAL" || record.matchedBy === "EMAIL_CONFIRMED";
  if (!verifiable) {
    return NextResponse.json({ error: "Only certificates added by the centre need verifying" }, { status: 409 });
  }
  if (record.verifiedById) {
    return NextResponse.json({ error: "This certificate is already verified" }, { status: 409 });
  }

  // Conditional update: a concurrent verify by another officer is not double-applied.
  const updated = await prisma.trainingRecord.updateMany({
    where: { id: record.id, verifiedById: null },
    data: { verifiedById: session.userId },
  });
  if (updated.count === 0) {
    return NextResponse.json({ error: "This certificate is already verified" }, { status: 409 });
  }

  await audit({
    action: "WRITE",
    resourceType: "TrainingRecord",
    resourceId: record.id,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "PII",
    before: { verifiedById: null },
    after: { verifiedById: session.userId, staffId: record.staffId, courseId: record.courseId, facilityId: record.staff.facilityId },
    ...networkContext(req),
    frameworks: ["NIST_AU-2"],
  });
  return NextResponse.json({ ok: true, id: record.id });
}
