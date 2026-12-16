import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

const Schema = z.object({
  outcome: z.enum(["PASSED", "PASSED_WITH_DEFICIENCIES", "FAILED"]),
  note: z.string().optional(),
});

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  if (session.role === "APPLICANT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const insp = await prisma.inspection.findUnique({
    where: { id: params.id },
    include: { application: true },
  });
  if (!insp) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.inspection.update({
    where: { id: insp.id },
    data: {
      completedAt: new Date(),
      outcome: parsed.data.outcome,
      notes: parsed.data.note,
    },
  });

  // Application status follows outcome
  let next: "INSPECTION_COMPLETE" | "PLAN_OF_CORRECTION";
  if (parsed.data.outcome === "PASSED_WITH_DEFICIENCIES") {
    next = "PLAN_OF_CORRECTION";
  } else {
    next = "INSPECTION_COMPLETE";
  }

  await prisma.application.update({
    where: { id: insp.application.id },
    data: {
      status: next,
      events: {
        create: {
          eventType: "INSPECTION_COMPLETED",
          fromStatus: insp.application.status,
          toStatus: next,
          actorId: session.userId,
          note:
            parsed.data.note ||
            `Inspection outcome: ${parsed.data.outcome.replace(/_/g, " ").toLowerCase()}`,
        },
      },
    },
  });

  return NextResponse.json({ ok: true });
}
