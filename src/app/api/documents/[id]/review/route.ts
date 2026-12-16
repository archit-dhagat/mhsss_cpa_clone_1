import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { audit, networkContext } from "@/lib/compliance/audit";

const Schema = z.object({
  status: z.enum(["ACCEPTED", "REJECTED"]),
  reviewerNote: z.string().nullable().optional(),
});

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  if (session.role === "APPLICANT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const doc = await prisma.document.findUnique({ where: { id: params.id } });
  if (!doc) return NextResponse.json({ error: "Not found" }, { status: 404 });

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
          : `Rejected: ${doc.fileName}${parsed.data.reviewerNote ? ` — ${parsed.data.reviewerNote}` : ""}`,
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
