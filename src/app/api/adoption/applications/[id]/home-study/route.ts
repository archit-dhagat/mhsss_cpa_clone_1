import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { staffCaseGuard } from "@/lib/adoption";
import { audit, networkContext } from "@/lib/compliance/audit";

const Schema = z.object({
  visitDate: z.string().refine((v) => !Number.isNaN(Date.parse(v)), "Invalid date"),
  recommendation: z.enum(["RECOMMEND", "NOT_RECOMMEND"]),
  summary: z.string().trim().min(1).max(4000),
});

// Record the home study (social investigation) during ASSESSMENT.
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const g = await staffCaseGuard(params.id);
  if (!g.ok) return g.response;
  const { session, app } = g;
  if (app.status !== "ASSESSMENT") {
    return NextResponse.json({ error: "The case is not at home study" }, { status: 400 });
  }
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please check the form" }, { status: 400 });
  const visit = new Date(parsed.data.visitDate);
  if (visit.getTime() > Date.now() + 86_400_000) {
    return NextResponse.json({ error: "The visit date cannot be in the future" }, { status: 400 });
  }

  await prisma.$transaction([
    prisma.adoptionHomeStudy.create({
      data: { applicationId: app.id, officerId: session.userId, visitDate: visit, recommendation: parsed.data.recommendation, summary: parsed.data.summary },
    }),
    prisma.adoptionEvent.create({
      data: {
        applicationId: app.id,
        eventType: "HOME_STUDY",
        note: parsed.data.recommendation === "RECOMMEND" ? "Home study: recommended" : "Home study: not recommended",
        actorId: session.userId,
      },
    }),
  ]);
  await audit({
    action: "WRITE",
    resourceType: "AdoptionHomeStudy",
    resourceId: app.id,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "PII",
    after: { recommendation: parsed.data.recommendation },
    ...networkContext(req),
    frameworks: ["NIST_AU-2"],
  });
  return NextResponse.json({ ok: true });
}
