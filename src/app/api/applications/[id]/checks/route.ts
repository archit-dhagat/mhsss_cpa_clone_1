import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole, type SessionPayload } from "@/lib/session";
import { canAccessRegion } from "@/lib/scope";
import { audit, networkContext } from "@/lib/compliance/audit";
import {
  agencyShortLabel,
  allPassed,
  applyChange,
  dateKey,
  resultLabel,
  validateChange,
  validateRecord,
  ALREADY_RECORDED,
} from "@/lib/external-checks";

// External checks (Guyana Fire Service, public health, optional building
// approval). GET lists them; POST records a result once (mode "record") or
// corrects a recorded result with a reason (mode "change"). Moving to
// REGISTERED is a separate, explicit step via /transition once every check
// passed, which also locks the results.

const Agency = z.enum(["FIRE_SERVICE", "PUBLIC_HEALTH", "BUILDING"]);
const Schema = z.object({
  mode: z.enum(["record", "change"]).default("record"),
  agency: Agency,
  result: z.enum(["PASSED", "FAILED", "PENDING"]),
  reference: z.string().max(80).optional(),
  notes: z.string().max(1000).optional(),
  /** Date the agency carried out the check (YYYY-MM-DD). Defaults to today; never in the future. */
  checkedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  /** Required for mode "change". */
  reason: z.string().max(2000).optional(),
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

const bad = (error: string) => NextResponse.json({ error }, { status: 400 });

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const g = await requireRole(["REGULATOR", "ADMIN"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return bad("Invalid input");
  const d = parsed.data;
  let checkedAt = new Date();
  if (d.checkedOn) {
    checkedAt = new Date(`${d.checkedOn}T12:00:00`);
    if (Number.isNaN(checkedAt.getTime())) return bad("Invalid date");
    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);
    if (checkedAt > endOfToday) return bad("The check date cannot be in the future");
  }

  const app = await loadInScope(params.id, session);
  if (!app) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (app.status !== "EXTERNAL_CHECKS") return bad("This application is not at the external checks stage");

  const current = app.externalChecks.find((c) => c.agency === d.agency) ?? null;
  const label = agencyShortLabel(d.agency);
  const now = new Date();

  if (d.mode === "change") {
    if (!current) return bad("This check has no result yet. Use Record check result.");
    const before = {
      status: current.status,
      completedOn: dateKey(current.completedAt),
      reference: current.reference,
      notes: current.notes,
    };
    const next = { result: d.result, checkedOn: d.checkedOn, reference: d.reference, reason: d.reason, notes: d.notes };
    const err = validateChange(before, next);
    if (err) return bad(err);
    const after = applyChange(before, next);
    const reason = (d.reason ?? "").trim();
    const completedAt = after.completedOn === before.completedOn ? current.completedAt : checkedAt;

    // Guard against a concurrent change: only update the row as it was read.
    const res = await prisma.externalCheck.updateMany({
      where: { id: current.id, status: current.status, completedAt: current.completedAt },
      data: {
        status: after.status,
        completedAt,
        reference: after.reference,
        notes: after.notes,
        changedById: session.userId,
        changedAt: now,
        changeReason: reason,
      },
    });
    if (res.count === 0) return bad("This check was changed by someone else. Reload the page.");
    const check = await prisma.externalCheck.findUnique({ where: { id: current.id } });

    const resultText =
      before.status !== after.status
        ? `changed from ${resultLabel(before.status)} to ${resultLabel(after.status)}`
        : "changed";
    await prisma.applicationEvent.create({
      data: {
        applicationId: app.id,
        eventType: "EXTERNAL_CHECK",
        actorId: session.userId,
        note: `${label} check ${resultText}: ${reason}`,
      },
    });
    await audit({
      action: "WRITE",
      resourceType: "ExternalCheck",
      resourceId: current.id,
      actorId: session.userId,
      actorEmail: session.email,
      actorRole: session.role,
      classification: "CONFIDENTIAL",
      severity: "WARN",
      before,
      after: { ...after },
      context: { event: "external_check.change", applicationId: app.id, agency: d.agency, reason },
      ...networkContext(req),
      frameworks: ["AUDIT"],
    });

    const all = await prisma.externalCheck.findMany({ where: { applicationId: app.id } });
    return NextResponse.json({ ok: true, check, readyToRegister: allPassed(all) });
  }

  // mode "record": a first result only.
  const recErr = validateRecord(current, { result: d.result, notes: d.notes });
  if (recErr) return bad(recErr);

  const done = d.result !== "PENDING";
  const data = {
    status: d.result,
    reference: d.reference?.trim() || null,
    notes: d.notes?.trim() || null,
    completedAt: done ? checkedAt : null,
    recordedById: session.userId,
  };
  let checkId: string;
  if (current) {
    const res = await prisma.externalCheck.updateMany({ where: { id: current.id, status: "PENDING" }, data });
    if (res.count === 0) return bad(ALREADY_RECORDED);
    checkId = current.id;
  } else {
    try {
      const created = await prisma.externalCheck.create({ data: { applicationId: app.id, agency: d.agency, ...data } });
      checkId = created.id;
    } catch {
      // Unique (application, agency): someone recorded it a moment ago.
      return bad(ALREADY_RECORDED);
    }
  }
  const check = await prisma.externalCheck.findUnique({ where: { id: checkId } });

  await prisma.applicationEvent.create({
    data: {
      applicationId: app.id,
      eventType: "EXTERNAL_CHECK",
      actorId: session.userId,
      note: `${label} check: ${d.result.toLowerCase()}${data.reference ? ` (ref ${data.reference})` : ""}${data.notes ? `. ${data.notes}` : ""}`,
    },
  });
  await audit({
    action: "WRITE",
    resourceType: "ExternalCheck",
    resourceId: checkId,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "CONFIDENTIAL",
    severity: "INFO",
    before: { status: current?.status ?? null },
    after: { status: data.status, completedOn: dateKey(data.completedAt), reference: data.reference },
    context: { event: "external_check.record", applicationId: app.id, agency: d.agency },
    ...networkContext(req),
    frameworks: ["AUDIT"],
  });

  const all = await prisma.externalCheck.findMany({ where: { applicationId: app.id } });
  return NextResponse.json({ ok: true, check, readyToRegister: allPassed(all) });
}
