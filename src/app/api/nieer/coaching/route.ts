import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

const Schema = z.object({
  staffId: z.string(),
  coachId: z.string(),
  occurredOn: z.string(),
  focus: z.string().min(2),
  feedback: z.string().min(2),
  followUpOn: z.string().optional(),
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

  const rec = await prisma.coachingSession.create({
    data: {
      staffId: parsed.data.staffId,
      coachId: parsed.data.coachId,
      occurredOn: new Date(parsed.data.occurredOn),
      focus: parsed.data.focus,
      feedbackJson: JSON.stringify({ notes: parsed.data.feedback }),
      followUpOn: parsed.data.followUpOn ? new Date(parsed.data.followUpOn) : null,
    },
  });
  return NextResponse.json({ ok: true, id: rec.id });
}
