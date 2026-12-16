import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { staffCaseGuard } from "@/lib/adoption";
import { audit, networkContext } from "@/lib/compliance/audit";

const Schema = z.object({
  court: z.string().trim().min(1).max(160),
  orderNumber: z.string().trim().min(1).max(60),
  orderDate: z.string().refine((v) => !Number.isNaN(Date.parse(v)), "Invalid date"),
});

// Record the adoption order made by the court.
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const g = await staffCaseGuard(params.id);
  if (!g.ok) return g.response;
  const { session, app } = g;
  if (app.status !== "COURT_PENDING") {
    return NextResponse.json({ error: "The case is not at court" }, { status: 400 });
  }
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please check the form" }, { status: 400 });
  const orderDate = new Date(parsed.data.orderDate);
  if (orderDate.getTime() > Date.now() + 86_400_000) {
    return NextResponse.json({ error: "The order date cannot be in the future" }, { status: 400 });
  }

  await prisma.$transaction([
    prisma.adoptionCourtOrder.create({
      data: { applicationId: app.id, court: parsed.data.court, orderNumber: parsed.data.orderNumber, orderDate, recordedById: session.userId },
    }),
    prisma.adoptionApplication.update({
      where: { id: app.id },
      data: {
        status: "ORDER_GRANTED",
        decidedAt: new Date(),
        events: {
          create: {
            eventType: "COURT_ORDER",
            fromStatus: app.status,
            toStatus: "ORDER_GRANTED",
            note: `Order ${parsed.data.orderNumber}`,
            actorId: session.userId,
          },
        },
      },
    }),
  ]);
  await audit({
    action: "DECISION",
    resourceType: "AdoptionCourtOrder",
    resourceId: app.id,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "PII",
    before: { status: app.status },
    after: { status: "ORDER_GRANTED" },
    ...networkContext(req),
    frameworks: ["NIST_AU-2"],
  });
  return NextResponse.json({ ok: true });
}
