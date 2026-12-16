import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

const Schema = z.object({
  classId: z.string().optional(),
  childFirstName: z.string().min(1),
  childLastName: z.string().min(1),
  childDob: z.string(),
  type: z.enum(["VISION", "HEARING", "DENTAL", "DEVELOPMENTAL", "HEALTH", "LEAD", "BMI"]),
  tool: z.string().min(2),
  performedOn: z.string(),
  result: z.enum(["PASS", "REFER", "DECLINED", "INVALID"]),
  referralProvider: z.string().optional(),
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

  const rec = await prisma.childScreening.create({
    data: {
      classId: parsed.data.classId,
      childFirstName: parsed.data.childFirstName,
      childLastName: parsed.data.childLastName,
      childDob: new Date(parsed.data.childDob),
      type: parsed.data.type,
      tool: parsed.data.tool,
      performedOn: new Date(parsed.data.performedOn),
      result: parsed.data.result,
      referralStatus: parsed.data.result === "REFER" ? "PENDING" : null,
      referralProvider: parsed.data.referralProvider,
    },
  });
  return NextResponse.json({ ok: true, id: rec.id });
}
