import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string; findingId: string } }
) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  if (session.role === "APPLICANT" || (session.role as string) === "PARENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const insp = await prisma.inspection.findUnique({ where: { id: params.id } });
  if (!insp) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (insp.completedAt) {
    return NextResponse.json({ error: "Inspection already closed" }, { status: 400 });
  }
  if (session.role === "INSPECTOR" && insp.inspectorId !== session.userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.inspectionFinding.delete({ where: { id: params.findingId } });
  return NextResponse.json({ ok: true });
}
