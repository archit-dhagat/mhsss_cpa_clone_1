import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { canAccessRegion } from "@/lib/scope";
import { audit, networkContext } from "@/lib/compliance/audit";

const Schema = z.object({
  status: z.enum(["ACCEPTED", "REJECTED"]),
  reviewerNote: z.string().nullable().optional(),
});

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  // CPA licensing officer (own region) or admin.
  const g = await requireRole(["REGULATOR", "ADMIN"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  if (parsed.data.status === "REJECTED" && !parsed.data.reviewerNote?.trim()) {
    return NextResponse.json({ error: "A reason is required" }, { status: 400 });
  }

  const doc = await prisma.document.findUnique({
    where: { id: params.id },
    include: { application: { select: { regionId: true } } },
  });
  if (!doc || !canAccessRegion(session, doc.application.regionId)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await prisma.document.update({
    where: { id: doc.id },
    data: {
      status: parsed.data.status,
      reviewerNote: parsed.data.reviewerNote ?? null,
    },
  });

  await prisma.applicationEvent.create({
    data: {
      applicationId: doc.applicationId,
      eventType: "DOC_REVIEW",
      actorId: session.userId,
      note:
        parsed.data.status === "ACCEPTED"
          ? `Accepted: ${doc.fileName}`
          : `Returned: ${doc.fileName}${parsed.data.reviewerNote ? ` — ${parsed.data.reviewerNote}` : ""}`,
    },
  });

  await audit({
    action: "DECISION",
    resourceType: "Document",
    resourceId: doc.id,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "CONFIDENTIAL",
    before: { status: doc.status },
    after: { status: parsed.data.status },
    context: { applicationId: doc.applicationId, fileName: doc.fileName },
    ...networkContext(req),
    frameworks: ["NIST_AU-2", "SOC2_CC7.2", "SOX_404_ITGC"],
  });

  return NextResponse.json({ ok: true });
}
