import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { canActOnInspection } from "@/lib/scope";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string; findingId: string } }
) {
  const g = await requireRole(["INSPECTOR", "REGULATOR", "ADMIN"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const insp = await prisma.inspection.findUnique({
    where: { id: params.id },
    include: { application: { select: { regionId: true } } },
  });
  if (!insp || !canActOnInspection(session, insp)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (insp.completedAt) {
    return NextResponse.json({ error: "Assessment already recorded" }, { status: 400 });
  }

  // Delete only a finding that belongs to this inspection.
  const res = await prisma.inspectionFinding.deleteMany({
    where: { id: params.findingId, inspectionId: insp.id },
  });
  if (res.count === 0) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
