import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { canAccessRegion } from "@/lib/scope";
import { fmtDateTime } from "@/lib/format";

const Schema = z.object({
  scheduledFor: z.string().min(1).max(40),
  inspectorId: z.string().max(64).optional(),
});

const SCHEDULABLE_FROM = ["REGISTERED", "COMPLIANCE_NOTICE", "PROVISIONAL"];

// Schedule a Performance Monitoring Assessment (Reg. 19). The assessment
// is assigned to an inspector who covers the application's region.
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const g = await requireRole(["REGULATOR", "INSPECTOR", "ADMIN"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const when = new Date(parsed.data.scheduledFor);
  if (Number.isNaN(when.getTime())) return NextResponse.json({ error: "Invalid date" }, { status: 400 });
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  if (when < startOfToday) {
    return NextResponse.json({ error: "The assessment date cannot be in the past" }, { status: 400 });
  }

  const app = await prisma.application.findUnique({
    where: { id: params.id },
    include: { inspections: { where: { completedAt: null }, select: { id: true } } },
  });
  if (!app || !canAccessRegion(session, app.regionId)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (!SCHEDULABLE_FROM.includes(app.status)) {
    return NextResponse.json({ error: "Application is not ready for assessment" }, { status: 400 });
  }
  if (app.inspections.length > 0) {
    return NextResponse.json({ error: "An assessment is already scheduled" }, { status: 400 });
  }

  // Pick the inspector: self (inspector), requested, or first covering the region.
  const coversRegion = { role: "INSPECTOR", status: "ACTIVE", coverageRegions: { some: { id: app.regionId } } };
  let inspectorId: string | null = null;
  if (session.role === "INSPECTOR") {
    inspectorId = session.userId;
  } else if (parsed.data.inspectorId) {
    const ok = await prisma.user.findFirst({ where: { id: parsed.data.inspectorId, ...coversRegion }, select: { id: true } });
    if (!ok) return NextResponse.json({ error: "Inspector does not cover this region" }, { status: 400 });
    inspectorId = ok.id;
  } else {
    const first = await prisma.user.findFirst({ where: coversRegion, orderBy: { createdAt: "asc" }, select: { id: true } });
    if (!first) return NextResponse.json({ error: "No inspector covers this region" }, { status: 400 });
    inspectorId = first.id;
  }

  const next = "ASSESSMENT_SCHEDULED";
  const [inspection] = await prisma.$transaction([
    prisma.inspection.create({
      data: { applicationId: app.id, inspectorId, scheduledFor: when },
    }),
    prisma.application.update({
      where: { id: app.id },
      data: {
        status: next,
        events: {
          create: {
            eventType: "INSPECTION_SCHEDULED",
            fromStatus: app.status,
            toStatus: next,
            actorId: session.userId,
            note: `Assessment scheduled for ${fmtDateTime(when)}`,
          },
        },
      },
    }),
  ]);

  return NextResponse.json({ ok: true, inspectorId, inspectionId: inspection.id });
}
