import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

const Schema = z.object({
  firstName: z.string().min(1).max(40),
  lastName: z.string().min(1).max(40),
  dateOfBirth: z.string(),
  ageGroup: z.enum(["INFANT", "TODDLER", "PRESCHOOL", "SCHOOL_AGE"]),
  hasDisability: z.boolean().optional(),
});

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  // Verify the case belongs to this user (admins can add for anyone)
  const caps = await prisma.capsApplication.findUnique({ where: { id: params.id } });
  if (!caps) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (session.role !== "ADMIN" && caps.applicantId !== session.userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Closed cases can't be modified; submitted is fine (reviewer will see)
  if (caps.status === "CLOSED" || caps.status === "DENIED" || caps.status === "WITHDRAWN") {
    return NextResponse.json(
      { error: `Cannot add a child to a case in status ${caps.status}` },
      { status: 400 }
    );
  }

  const child = await prisma.capsChild.create({
    data: {
      applicationId: caps.id,
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      dateOfBirth: new Date(parsed.data.dateOfBirth),
      ageGroup: parsed.data.ageGroup,
      hasDisability: parsed.data.hasDisability ?? false,
    },
  });

  // If the case is already APPROVED, flip it back to DOCS_REQUESTED so the
  // case manager re-validates eligibility for the new child (real-world flow).
  if (caps.status === "APPROVED") {
    await prisma.capsApplication.update({
      where: { id: caps.id },
      data: { status: "DOCS_REQUESTED" },
    });
  }

  return NextResponse.json({ ok: true, child });
}
