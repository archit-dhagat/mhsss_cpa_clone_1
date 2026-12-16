import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { canActOnInspection } from "@/lib/scope";

const Schema = z.object({
  indicatorCode: z.string().min(1).max(40),
  description: z.string().min(2).max(400),
  severity: z.enum(["A", "B", "C", "D"]),
  correctable: z.boolean().default(true),
});

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const g = await requireRole(["INSPECTOR", "REGULATOR", "ADMIN"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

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
