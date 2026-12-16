import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { staffCaseGuard } from "@/lib/adoption";
import { CASE_CATEGORY_LABEL } from "@/lib/adoption-statuses";
import { audit, networkContext } from "@/lib/compliance/audit";

const Schema = z.object({ caseCategory: z.enum(["LOCAL", "OVERSEAS_GUYANESE", "NON_GUYANESE"]) });

// Set the case category (the "for official use" box on Form A).
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const g = await staffCaseGuard(params.id);
  if (!g.ok) return g.response;
  const { session, app } = g;
  if (["REJECTED", "CLOSED"].includes(app.status)) {
    return NextResponse.json({ error: "The case is closed" }, { status: 400 });
  }
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose a category" }, { status: 400 });

  await prisma.adoptionApplication.update({
    where: { id: app.id },
    data: {
      caseCategory: parsed.data.caseCategory,
      events: {
        create: { eventType: "CATEGORY", note: `Case category: ${CASE_CATEGORY_LABEL[parsed.data.caseCategory]}`, actorId: session.userId },
      },
    },
  });
  await audit({
    action: "WRITE",
    resourceType: "AdoptionApplication",
    resourceId: app.id,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "PII",
    before: { caseCategory: app.caseCategory },
    after: { caseCategory: parsed.data.caseCategory },
    ...networkContext(req),
    frameworks: ["NIST_AU-2"],
  });
  return NextResponse.json({ ok: true });
}
