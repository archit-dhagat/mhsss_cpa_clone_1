import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { staffScope } from "@/lib/scope";
import { audit, networkContext } from "@/lib/compliance/audit";
import { firstIssue, certificateSchema, isEditable } from "../staff/_lib/rules";

// Manual certificate: the owner adds a Coursera verify link for training
// done outside the programme (for example an earlier Guyana cohort). It does
// not count as completed until a CPA officer confirms it.

export async function POST(req: NextRequest) {
  const g = await requireRole(["APPLICANT"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const parsed = certificateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json(firstIssue(parsed.error), { status: 400 });
  const d = parsed.data;

  const staff = await prisma.centreStaff.findFirst({
    where: { AND: [{ id: d.staffId }, staffScope(session)] },
    select: { id: true, status: true },
  });
  if (!staff) return NextResponse.json({ error: "Staff member not found" }, { status: 404 });
  if (!isEditable(staff)) return NextResponse.json({ error: "This person has left the centre." }, { status: 409 });

  const course = await prisma.trainingCourse.findUnique({ where: { id: d.courseId }, select: { id: true } });
  if (!course) return NextResponse.json({ error: "Choose a course", field: "courseId" }, { status: 400 });

  const elsewhere = await prisma.trainingRecord.findFirst({
    where: { verifyUrl: d.verifyUrl, NOT: { staffId: staff.id } },
    select: { id: true },
  });
  if (elsewhere) {
    return NextResponse.json({ error: "This certificate link is already used for someone else.", field: "verifyUrl" }, { status: 409 });
  }

  // Never replace progress from the provider or a confirmed certificate:
  // only a new record, or an existing unconfirmed manual one, may be written.
  const existing = await prisma.trainingRecord.findUnique({
    where: { staffId_courseId: { staffId: staff.id, courseId: course.id } },
    select: { id: true, source: true, verifiedById: true },
  });
  if (existing && !(existing.source === "MANUAL" && !existing.verifiedById)) {
    return NextResponse.json({ error: "This course is already on record for this person.", field: "courseId" }, { status: 409 });
  }

  const record = existing
    ? await prisma.trainingRecord.update({
        where: { id: existing.id },
        data: { verifyUrl: d.verifyUrl, isCompleted: true, verifiedById: null },
        select: { id: true },
      })
    : await prisma.trainingRecord.create({
        data: {
          staffId: staff.id,
          courseId: course.id,
          source: "MANUAL",
          matchedBy: "MANUAL",
          isCompleted: true,
          verifyUrl: d.verifyUrl,
          verifiedById: null,
        },
        select: { id: true },
      });

  await audit({
    action: "WRITE",
    resourceType: "TrainingRecord",
    resourceId: record.id,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "PII",
    after: { staffId: staff.id, courseId: course.id, source: "MANUAL", verified: false },
    context: { operation: existing ? "replace_manual_certificate" : "add_manual_certificate" },
    ...networkContext(req),
    frameworks: ["AUDIT"],
  });

  return NextResponse.json({ ok: true, id: record.id }, { status: existing ? 200 : 201 });
}
