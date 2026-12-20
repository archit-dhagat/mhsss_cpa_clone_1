import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { STAFF_POSITIONS } from "@/lib/training/types";
import { audit, networkContext } from "@/lib/compliance/audit";

export const dynamic = "force-dynamic";

const Body = z
  .object({
    id: z.string().trim().min(1).max(64),
    recommended: z.boolean().optional(),
    // Empty list = every position.
    positions: z.array(z.enum(STAFF_POSITIONS)).max(STAFF_POSITIONS.length).optional(),
    dueWithinDays: z.number().int().min(1).max(3650).nullable().optional(),
  })
  .refine((b) => b.recommended !== undefined || b.positions !== undefined || b.dueWithinDays !== undefined, "Nothing to change");

// Recommended course settings (placeholders until confirmed by the CPA).
export async function PUT(req: NextRequest) {
  const g = await requireRole(["ADMIN"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Please check the values" }, { status: 400 });
  }
  const d = parsed.data;

  const before = await prisma.trainingCourse.findUnique({
    where: { id: d.id },
    select: { id: true, recommended: true, positions: true, dueWithinDays: true },
  });
  if (!before) return NextResponse.json({ error: "Course not found" }, { status: 404 });

  const data: { recommended?: boolean; positions?: string | null; dueWithinDays?: number | null } = {};
  if (d.recommended !== undefined) data.recommended = d.recommended;
  if (d.positions !== undefined) {
    // Stored in a fixed order so the same choice always reads the same.
    const set = new Set(d.positions);
    data.positions = set.size ? STAFF_POSITIONS.filter((p) => set.has(p)).join(",") : null;
  }
  if (d.dueWithinDays !== undefined) data.dueWithinDays = d.dueWithinDays;

  const after = await prisma.trainingCourse.update({
    where: { id: d.id },
    data,
    select: { id: true, recommended: true, positions: true, dueWithinDays: true },
  });

  await audit({
    action: "WRITE",
    resourceType: "TrainingCourse",
    resourceId: d.id,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "PII",
    before: { recommended: before.recommended, positions: before.positions, dueWithinDays: before.dueWithinDays },
    after: { recommended: after.recommended, positions: after.positions, dueWithinDays: after.dueWithinDays },
    ...networkContext(req),
    frameworks: ["NIST_AU-2"],
  });
  return NextResponse.json({ ok: true, course: after });
}
