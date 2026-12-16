import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

const Schema = z.object({
  staffId: z.string(),
  type: z.enum(["BA", "MA", "EDD", "ASSOCIATES", "CDA", "TCC", "OTHER"]),
  field: z.enum(["ECE", "CHILD_DEV", "ELEM_ED", "SPED", "OTHER"]).optional(),
  institution: z.string().min(2),
  awardedOn: z.string(),
  verified: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  if (session.role === "APPLICANT" || (session.role as string) === "PARENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const rec = await prisma.credential.create({
    data: {
      staffId: parsed.data.staffId,
      type: parsed.data.type,
      field: parsed.data.field,
      institution: parsed.data.institution,
      awardedOn: new Date(parsed.data.awardedOn),
      verifiedAt: parsed.data.verified ? new Date() : null,
      verifiedBy: parsed.data.verified ? session.email : null,
    },
  });
  return NextResponse.json({ ok: true, id: rec.id });
}
