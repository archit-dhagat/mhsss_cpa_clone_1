import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { canTransition, type AppStatus } from "@/lib/statuses";
import { audit, networkContext } from "@/lib/compliance/audit";

const Schema = z.object({
  toStatus: z.string(),
  note: z.string().optional(),
  claimAsReviewer: z.boolean().optional(),
});

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  if (session.role === "APPLICANT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  const app = await prisma.application.findUnique({ where: { id: params.id } });
  if (!app) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const to = parsed.data.toStatus as AppStatus;
  if (!canTransition(app.status as AppStatus, to)) {
    return NextResponse.json(
      { error: `Cannot transition from ${app.status} to ${to}` },
      { status: 400 }
    );
  }

  await prisma.application.update({
    where: { id: app.id },
    data: {
      status: to,
      ...(parsed.data.claimAsReviewer && !app.reviewerId ? { reviewerId: session.userId } : {}),
      ...(to === "DENIED" || to === "LICENSE_ISSUED" ? { decidedAt: new Date() } : {}),
      events: {
        create: {
          eventType: "STATUS_CHANGE",
          fromStatus: app.status,
          toStatus: to,
          note: parsed.data.note,
          actorId: session.userId,
        },
      },
    },
  });

  await audit({
    action: "DECISION",
    resourceType: "Application",
    resourceId: app.id,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "PII",
    before: { status: app.status },
    after: { status: to },
    context: { note: parsed.data.note ?? null },
    ...networkContext(req),
    frameworks: ["NIST_AU-2", "SOC2_CC7.2", "SOX_404_ITGC"],
  });

  return NextResponse.json({ ok: true });
}
