import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { facilityScope, staffScope } from "@/lib/scope";
import { audit, networkContext } from "@/lib/compliance/audit";
import { newExternalId } from "@/lib/training/external-id";
import { staffSummary } from "@/lib/training/summary";
import { firstIssue, staffCreateSchema } from "./_lib/rules";

// Centre staff roster. GET: the caller's scope (owner, region or all).
// POST: add one person to a centre the caller owns (or any, for ADMIN).

export async function GET(req: NextRequest) {
  const g = await requireRole(["APPLICANT", "REGULATOR", "INSPECTOR", "ADMIN"]);
  if (!g.ok) return g.response;
  const facilityId = req.nextUrl.searchParams.get("facilityId")?.trim() || undefined;

  const [staff, courses] = await Promise.all([
    prisma.centreStaff.findMany({
      where: { AND: [staffScope(g.session), facilityId ? { facilityId } : {}] },
      orderBy: [{ facilityId: "asc" }, { fullName: "asc" }],
      select: {
        id: true,
        facilityId: true,
        fullName: true,
        email: true,
        phone: true,
        position: true,
        status: true,
        startedAt: true,
        endedAt: true,
        trainingState: true,
        invitedAt: true,
        externalId: true,
        records: {
          select: { courseId: true, overallProgress: true, isCompleted: true, source: true, verifiedById: true },
        },
      },
    }),
    prisma.trainingCourse.findMany({ select: { id: true, contentType: true, recommended: true, positions: true } }),
  ]);

  // The opaque provider id is for the administrator only (it reconciles
  // Coursera's report against the roster); other roles never receive it.
  const isAdmin = g.session.role === "ADMIN";
  return NextResponse.json({
    staff: staff.map(({ records, externalId, ...s }) => ({
      ...s,
      ...(isAdmin ? { externalId } : {}),
      summary: staffSummary({ ...s, records }, courses),
    })),
  });
}

export async function POST(req: NextRequest) {
  const g = await requireRole(["APPLICANT", "ADMIN"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const parsed = staffCreateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json(firstIssue(parsed.error), { status: 400 });
  const d = parsed.data;

  const facility = await prisma.facility.findFirst({
    where: { AND: [{ id: d.facilityId }, facilityScope(session)] },
    select: { id: true, status: true },
  });
  if (!facility) return NextResponse.json({ error: "Centre not found" }, { status: 404 });
  if (facility.status !== "ACTIVE") {
    return NextResponse.json({ error: "Staff can only be added to an active centre." }, { status: 409 });
  }

  if (d.email) {
    const dup = await prisma.centreStaff.findFirst({
      where: { facilityId: facility.id, status: "ACTIVE", email: { equals: d.email, mode: "insensitive" } },
      select: { id: true },
    });
    if (dup) return NextResponse.json({ error: "Someone on this roster already has that email.", field: "email" }, { status: 409 });
  }

  const created = await prisma.centreStaff.create({
    data: {
      facilityId: facility.id,
      fullName: d.fullName,
      email: d.email ?? null,
      phone: d.phone ?? null,
      position: d.position,
      startedAt: d.startDate,
      externalId: newExternalId(),
    },
    select: { id: true, status: true, trainingState: true, position: true },
  });

  await audit({
    action: "WRITE",
    resourceType: "CentreStaff",
    resourceId: created.id,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "PII",
    after: { facilityId: facility.id, position: created.position, status: created.status, trainingState: created.trainingState },
    context: { operation: "create" },
    ...networkContext(req),
    frameworks: ["AUDIT"],
  });

  return NextResponse.json({ ok: true, id: created.id }, { status: 201 });
}
