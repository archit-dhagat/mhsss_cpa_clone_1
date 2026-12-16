import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

const Schema = z.object({
  staffId: z.string(),
  topic: z.string().min(2),
  hours: z.number().positive().max(40),
  occurredOn: z.string(), // ISO
  providerOrg: z.string().min(2),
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

  const rec = await prisma.pdRecord.create({
    data: {
      staffId: parsed.data.staffId,
      topic: parsed.data.topic,
      hours: parsed.data.hours,
      occurredOn: new Date(parsed.data.occurredOn),
      providerOrg: parsed.data.providerOrg,
      attestedBy: session.email,
    },
  });
  return NextResponse.json({ ok: true, id: rec.id });
}
