import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { calcWeeklyRate, centreOfExcellenceUpliftPct } from "@/lib/reference";

const Schema = z.object({
  decision: z.enum(["UNDER_REVIEW", "APPROVED", "DENIED", "DOCS_REQUESTED"]),
  reviewerNotes: z.string().optional(),
});

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  if (session.role === "APPLICANT" || session.role === "PARENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const c = await prisma.capsApplication.findUnique({
    where: { id: params.id },
    include: { children: true },
  });
  if (!c) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const decision = parsed.data.decision;
  const now = new Date();

  let extraData: Record<string, any> = {};
  if (decision === "APPROVED") {
    const certifiedUntil = new Date(now);
    certifiedUntil.setFullYear(certifiedUntil.getFullYear() + 1);
    extraData.decidedAt = now;
    extraData.certifiedUntil = certifiedUntil;
  }
  if (decision === "DENIED") extraData.decidedAt = now;

  await prisma.capsApplication.update({
    where: { id: c.id },
    data: {
      status: decision,
      reviewerNotes: parsed.data.reviewerNotes ?? c.reviewerNotes,
      ...extraData,
    },
  });

  // Auto-issue placeholder scholarships on approval (use the first CAPS-accepting facility)
  if (decision === "APPROVED" && c.children.length > 0) {
    const acceptingFacility = await prisma.facility.findFirst({
      where: { acceptsCaps: true },
    });
    if (acceptingFacility) {
      const certifiedUntil = (extraData.certifiedUntil as Date) ?? new Date();
      for (const child of c.children) {
        // TODO(phase-5): temporary uplift rule (centre of excellence → 42%, else 0) until the subsidy rewrite.
        const weeklyRate = calcWeeklyRate(child.ageGroup, acceptingFacility.licenseType as "CCLC" | "FCCLH", acceptingFacility.centreOfExcellence);
        const qrUplift = centreOfExcellenceUpliftPct(acceptingFacility.centreOfExcellence);
        await prisma.capsScholarship.create({
          data: {
            applicationId: c.id,
            childId: child.id,
            childName: `${child.firstName} ${child.lastName}`,
            facilityId: acceptingFacility.id,
            scheduleType: "FULL_TIME",
            weeklyRate,
            qrUpliftPct: qrUplift,
            effectiveAt: now,
            endsAt: certifiedUntil,
            status: "ACTIVE",
          },
        });
      }
    }
  }

  return NextResponse.json({ ok: true });
}
