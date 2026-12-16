import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

const Schema = z.object({
  facilityId: z.string(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  role: z.enum(["LEAD", "ASSISTANT", "DIRECTOR", "FLOATER", "COACH"]),
  email: z.string().email().optional(),
  hireDate: z.string().optional(),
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

  const rec = await prisma.staff.create({
    data: {
      facilityId: parsed.data.facilityId,
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      role: parsed.data.role,
      email: parsed.data.email,
      hireDate: parsed.data.hireDate ? new Date(parsed.data.hireDate) : new Date(),
    },
  });
  return NextResponse.json({ ok: true, id: rec.id });
}
