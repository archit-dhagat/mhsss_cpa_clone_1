import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { canActOnInspection } from "@/lib/scope";
import { isStandardArea } from "@/lib/assessment-areas";
import { audit, networkContext } from "@/lib/compliance/audit";

// Mark a Minimum Standards area satisfactory (POST, note updatable) or undo the mark (DELETE).
// Findings do not block the mark. Read-only once the outcome is recorded.

const MarkSchema = z.object({
  areaCode: z.string().min(1).max(40),
  note: z.string().max(500).optional(),
});
const UnmarkSchema = z.object({ areaCode: z.string().min(1).max(40) });

type Session = { userId: string; email: string; role: string };

async function load(req: NextRequest, id: string) {
  const g = await requireRole(["INSPECTOR", "REGULATOR", "ADMIN"]);
  if (!g.ok) return { error: g.response } as const;
  const session = g.session;
  const insp = await prisma.inspection.findUnique({
    where: { id },
    include: { application: { select: { regionId: true } } },
  });
  if (!insp || !canActOnInspection(session, insp)) {
    return { error: NextResponse.json({ error: "Not found" }, { status: 404 }) } as const;
  }
  if (insp.completedAt) {
    return { error: NextResponse.json({ error: "Assessment already recorded" }, { status: 400 }) } as const;
  }
  return { session, insp } as const;
}

function auditMark(req: NextRequest, session: Session, inspectionId: string, event: string, extra: Record<string, unknown>) {
  return audit({
    action: event === "assessment.area_mark" ? "WRITE" : "DELETE",
    resourceType: "Inspection",
    resourceId: inspectionId,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "INTERNAL",
    ...extra,
    ...networkContext(req),
    frameworks: ["AUDIT"],
  });
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const body = await req.json().catch(() => null);
  const ctx = await load(req, params.id);
  if ("error" in ctx) return ctx.error;
  const { session, insp } = ctx;

  const parsed = MarkSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const { areaCode } = parsed.data;
  if (!isStandardArea(areaCode)) return NextResponse.json({ error: "Unknown area" }, { status: 400 });
  const note = parsed.data.note?.trim() || null;

  const prev = await prisma.inspectionAreaMark.findUnique({
    where: { inspectionId_areaCode: { inspectionId: insp.id, areaCode } },
  });
  const mark = await prisma.inspectionAreaMark.upsert({
    where: { inspectionId_areaCode: { inspectionId: insp.id, areaCode } },
    create: { inspectionId: insp.id, areaCode, note, markedById: session.userId },
    update: { note, markedById: session.userId, markedAt: new Date() },
  });

  await auditMark(req, session, insp.id, "assessment.area_mark", {
    before: prev ? { areaCode, marked: true, note: prev.note } : { areaCode, marked: false },
    after: { areaCode, marked: true, note },
    context: { event: "assessment.area_mark", areaCode, applicationId: insp.applicationId },
  });

  return NextResponse.json({ ok: true, mark });
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const body = await req.json().catch(() => null);
  const ctx = await load(req, params.id);
  if ("error" in ctx) return ctx.error;
  const { session, insp } = ctx;

  const parsed = UnmarkSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const { areaCode } = parsed.data;
  if (!isStandardArea(areaCode)) return NextResponse.json({ error: "Unknown area" }, { status: 400 });

  const prev = await prisma.inspectionAreaMark.findUnique({
    where: { inspectionId_areaCode: { inspectionId: insp.id, areaCode } },
  });
  if (!prev) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await prisma.inspectionAreaMark.delete({ where: { id: prev.id } });

  await auditMark(req, session, insp.id, "assessment.area_unmark", {
    before: { areaCode, marked: true, note: prev.note },
    after: { areaCode, marked: false },
    context: { event: "assessment.area_unmark", areaCode, applicationId: insp.applicationId },
  });

  return NextResponse.json({ ok: true });
}
