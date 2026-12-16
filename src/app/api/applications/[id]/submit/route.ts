import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";

// Provider submits (or resubmits) their own application.
export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  const g = await requireRole(["APPLICANT"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const app = await prisma.application.findFirst({
    where: { id: params.id, applicantId: session.userId },
  });
  if (!app) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (app.status !== "DRAFT" && app.status !== "DOCS_REQUESTED") {
    return NextResponse.json({ error: "Cannot submit from this state" }, { status: 400 });
  }

  const next = "SUBMITTED";
  await prisma.application.update({
    where: { id: app.id },
    data: {
      status: next,
      submittedAt: app.submittedAt ?? new Date(),
      events: {
        create: {
          eventType: "STATUS_CHANGE",
          fromStatus: app.status,
          toStatus: next,
          actorId: session.userId,
          note:
            app.status === "DOCS_REQUESTED"
              ? "Resubmitted after addressing requested documents"
              : "Application submitted for review",
        },
      },
    },
  });

  return NextResponse.json({ ok: true });
}
