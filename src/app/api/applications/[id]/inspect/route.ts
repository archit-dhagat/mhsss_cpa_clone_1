import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

const Schema = z.object({
  scheduledFor: z.string().min(1),
});

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  if (session.role === "APPLICANT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const app = await prisma.application.findUnique({ where: { id: params.id } });
  if (!app) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (app.status !== "APPROVED" && app.status !== "PLAN_OF_CORRECTION") {
    return NextResponse.json({ error: "Application is not ready for inspection" }, { status: 400 });
  }

  const when = new Date(parsed.data.scheduledFor);
  await prisma.inspection.create({
    data: {
      applicationId: app.id,
      inspectorId: session.userId,
      scheduledFor: when,
    },
  });

  await prisma.application.update({
    where: { id: app.id },
    data: {
      status: "INSPECTION_SCHEDULED",
      events: {
        create: {
          eventType: "INSPECTION_SCHEDULED",
          fromStatus: app.status,
          toStatus: "INSPECTION_SCHEDULED",
          actorId: session.userId,
          note: `Inspection scheduled for ${when.toLocaleString()}`,
        },
      },
    },
  });

  return NextResponse.json({ ok: true });
}
