import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

const Schema = z.object({
  classId: z.string(),
  observerName: z.string().min(2),
  tool: z.enum(["CLASS", "ECERS-3", "ITERS-3", "FCCERS-R"]),
  observedOn: z.string(),
  domainScores: z.record(z.string(), z.number()),
  overallScore: z.number().min(1).max(7),
  triggerImprovementPlan: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  if (session.role === "APPLICANT" || (session.role as string) === "PARENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const cls = await prisma.preKClass.findUnique({ where: { id: parsed.data.classId } });
  if (!cls) return NextResponse.json({ error: "Class not found" }, { status: 404 });

  const obs = await prisma.classroomObservation.create({
    data: {
      classId: parsed.data.classId,
      observerName: parsed.data.observerName,
      tool: parsed.data.tool,
      observedOn: new Date(parsed.data.observedOn),
      domainScoresJson: JSON.stringify(parsed.data.domainScores),
      overallScore: parsed.data.overallScore,
    },
  });

  if (parsed.data.triggerImprovementPlan || parsed.data.overallScore < 5.0) {
    await prisma.improvementPlan.create({
      data: {
        siteId: cls.siteId,
        triggeredByObsId: obs.id,
        goalsJson: JSON.stringify([
          {
            focus: "Instructional support",
            action: "Coach-led cycle of 4 sessions focused on weak CLASS domains",
            dueOn: new Date(Date.now() + 90 * 86400_000).toISOString(),
            status: "OPEN",
          },
        ]),
        status: "ACTIVE",
      },
    });
  }

  return NextResponse.json({ ok: true, id: obs.id });
}
