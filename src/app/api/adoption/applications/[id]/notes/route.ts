import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { staffCaseGuard } from "@/lib/adoption";
import { audit, networkContext } from "@/lib/compliance/audit";

const Schema = z.object({ body: z.string().trim().min(1).max(4000) });

// Staff case note. Notes are never shown to the applicant.
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const g = await staffCaseGuard(params.id);
  if (!g.ok) return g.response;
  const { session, app } = g;
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Write a note first" }, { status: 400 });

  await prisma.adoptionNote.create({ data: { applicationId: app.id, authorId: session.userId, body: parsed.data.body } });
  await audit({
    action: "WRITE",
    resourceType: "AdoptionNote",
    resourceId: app.id,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "PII",
    ...networkContext(req),
    frameworks: ["NIST_AU-2"],
  });
  return NextResponse.json({ ok: true });
}
