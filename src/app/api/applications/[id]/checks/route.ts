import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole, type SessionPayload } from "@/lib/session";
import { canAccessRegion } from "@/lib/scope";

// External checks (Guyana Fire Service, public health, optional building
// approval). GET lists them; POST records a result. Moving to REGISTERED
// is a separate, explicit step via /transition once every check passed.

const Agency = z.enum(["FIRE_SERVICE", "PUBLIC_HEALTH", "BUILDING"]);
const Schema = z.object({
  agency: Agency,
  result: z.enum(["PASSED", "FAILED", "PENDING"]),
  reference: z.string().max(80).optional(),
  notes: z.string().max(1000).optional(),
  /** Date the agency carried out the check (YYYY-MM-DD). Defaults to today; never in the future. */
  checkedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

async function loadInScope(id: string, session: SessionPayload) {
  const app = await prisma.application.findUnique({
    where: { id },
    include: { externalChecks: { orderBy: { requestedAt: "asc" } } },
  });
  if (!app || !canAccessRegion(session, app.regionId)) return null;
  return app;
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const g = await requireRole(["REGULATOR", "INSPECTOR", "ADMIN"]);
  if (!g.ok) return g.response;
  const app = await loadInScope(params.id, g.session);
  if (!app) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ status: app.status, checks: app.externalChecks });
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const g = await requireRole(["REGULATOR", "ADMIN"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const d = parsed.data;
  let checkedAt = new Date();
  if (d.checkedOn) {
    checkedAt = new Date(`${d.checkedOn}T12:00:00`);
    if (Number.isNaN(checkedAt.getTime())) return NextResponse.json({ error: "Invalid date" }, { status: 400 });
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);
    if (checkedAt > endOfToday) return NextResponse.json({ error: "The check date cannot be in the future" }, { status: 400 });
  }

  const app = await loadInScope(params.id, session);
  if (!app) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (app.status !== "EXTERNAL_CHECKS") {
    return NextResponse.json({ error: "This application is not at the external checks stage" }, { status: 400 });
  }

  const done = d.result !== "PENDING";
  const check = await prisma.externalCheck.upsert({
    where: { applicationId_agency: { applicationId: app.id, agency: d.agency } },
    create: {
      applicationId: app.id,
      agency: d.agency,
      status: d.result,
      reference: d.reference,
      notes: d.notes,
      completedAt: done ? checkedAt : null,
      recordedById: session.userId,
    },
    update: {
      status: d.result,
      reference: d.reference,
      notes: d.notes,
      completedAt: done ? checkedAt : null,
      recordedById: session.userId,
    },
  });

  const label = d.agency === "FIRE_SERVICE" ? "Fire Service" : d.agency === "PUBLIC_HEALTH" ? "Public health" : "Building";
  await prisma.applicationEvent.create({
    data: {
      applicationId: app.id,
      eventType: "EXTERNAL_CHECK",
      actorId: session.userId,
      note: `${label} check: ${d.result.toLowerCase()}${d.reference ? ` (ref ${d.reference})` : ""}${d.notes ? `. ${d.notes}` : ""}`,
    },
  });

  const all = await prisma.externalCheck.findMany({ where: { applicationId: app.id } });
  const readyToRegister = all.length > 0 && all.every((c) => c.status === "PASSED");
  return NextResponse.json({ ok: true, check, readyToRegister });
}
