import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { findDoc } from "@/lib/documents";
import { canAccessRegion } from "@/lib/scope";

const Schema = z.object({
  kind: z.string().max(40),
  fileName: z.string().trim().min(1).max(200),
  sizeBytes: z.number().int().nonnegative().max(50 * 1024 * 1024).default(0),
});

// Provider uploads to their own application; a CPA officer in the
// application's region (or an admin) may upload on the provider's behalf.
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const g = await requireRole(["APPLICANT", "REGULATOR", "ADMIN"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }
  if (!findDoc(parsed.data.kind)) {
    return NextResponse.json({ error: "Unknown document kind" }, { status: 400 });
  }

  const app = await prisma.application.findUnique({ where: { id: params.id } });
  const allowed =
    !!app &&
    (session.role === "APPLICANT" ? app.applicantId === session.userId : canAccessRegion(session, app.regionId));
  if (!app || !allowed) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const doc = await prisma.document.create({
    data: {
      applicationId: app.id,
      kind: parsed.data.kind,
      fileName: parsed.data.fileName,
      sizeBytes: parsed.data.sizeBytes,
      status: "PENDING",
    },
  });

  await prisma.applicationEvent.create({
    data: {
      applicationId: app.id,
      eventType: "DOC_UPLOAD",
      actorId: session.userId,
      note: `${findDoc(parsed.data.kind)?.label}: ${parsed.data.fileName}`,
    },
  });

  return NextResponse.json({ id: doc.id });
}
