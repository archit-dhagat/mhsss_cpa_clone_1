import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { findDoc } from "@/lib/documents";

const Schema = z.object({
  kind: z.string(),
  fileName: z.string().min(1),
  sizeBytes: z.number().int().nonnegative().default(0),
});

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }
  if (!findDoc(parsed.data.kind)) {
    return NextResponse.json({ error: "Unknown document kind" }, { status: 400 });
  }

  const app = await prisma.application.findFirst({
    where: {
      id: params.id,
      OR: [{ applicantId: session.userId }, { reviewerId: session.userId }],
    },
  });
  if (!app) return NextResponse.json({ error: "Not found" }, { status: 404 });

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
