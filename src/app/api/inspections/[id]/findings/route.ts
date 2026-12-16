import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

const Schema = z.object({
  indicatorCode: z.string().min(1).max(40),
  description: z.string().min(2).max(400),
  severity: z.enum(["A", "B", "C", "D"]),
  correctable: z.boolean().default(true),
});

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  if (session.role === "APPLICANT" || (session.role as string) === "PARENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const insp = await prisma.inspection.findUnique({ where: { id: params.id } });
  if (!insp) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (insp.completedAt) {
    return NextResponse.json({ error: "Inspection already closed" }, { status: 400 });
  }
  if (session.role === "INSPECTOR" && insp.inspectorId !== session.userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const finding = await prisma.inspectionFinding.create({
    data: {
      inspectionId: insp.id,
      indicatorCode: parsed.data.indicatorCode,
      description: parsed.data.description,
      severity: parsed.data.severity,
      correctable: parsed.data.correctable,
    },
  });
  return NextResponse.json({ ok: true, finding });
}
