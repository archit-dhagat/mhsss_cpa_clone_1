import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole, type SessionPayload } from "@/lib/session";
import { audit, networkContext } from "@/lib/compliance/audit";
import { canHoldDraft, draftKey, parseDraftBody, parseDraftKind, type DraftKind, DRAFT_ROLES } from "@/lib/drafts";
import type { Prisma } from "@prisma/client";

/*
 * The signed-in user's own saved draft of one application form.
 *   GET    → { step, data, updatedAt }, or 204 when there is no draft (not an error, so the
 *            browser does not log a failed request on every blank form)
 *   PUT    → upsert { step, data } (body capped at 64 KB)
 *   DELETE → remove it
 * The owner is always the session user: there is no id in the URL and any
 * userId in the body is ignored. Roles mirror each form's submit route.
 */

type Ctx = { params: { kind: string } };

async function guard(
  kindParam: string
): Promise<{ ok: true; kind: DraftKind; session: SessionPayload } | { ok: false; response: NextResponse }> {
  const kind = parseDraftKind(kindParam);
  if (!kind) return { ok: false, response: NextResponse.json({ error: "Not found" }, { status: 404 }) };
  const g = await requireRole(DRAFT_ROLES);
  if (!g.ok) return g;
  if (!canHoldDraft(g.session.role, kind)) {
    return { ok: false, response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { ok: true, kind, session: g.session };
}

export async function GET(_req: NextRequest, { params }: Ctx) {
  const g = await guard(params.kind);
  if (!g.ok) return g.response;
  const d = await prisma.applicationDraft.findUnique({
    where: draftKey(g.session.userId, g.kind),
    select: { step: true, data: true, updatedAt: true },
  });
  if (!d) return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  return NextResponse.json(d, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(req: NextRequest, { params }: Ctx) {
  const g = await guard(params.kind);
  if (!g.ok) return g.response;
  const parsed = parseDraftBody(await req.text(), g.kind);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: parsed.status });
  const { step, data } = parsed.body;
  const explicit = req.nextUrl.searchParams.get("explicit") === "1";

  const existed = await prisma.applicationDraft.findUnique({ where: draftKey(g.session.userId, g.kind), select: { id: true } });
  const d = await prisma.applicationDraft.upsert({
    where: draftKey(g.session.userId, g.kind),
    create: { userId: g.session.userId, kind: g.kind, step, data: data as Prisma.InputJsonObject },
    update: { step, data: data as Prisma.InputJsonObject },
    select: { id: true, updatedAt: true },
  });
  // Logged when a draft is first created or saved on purpose, not on every autosave.
  // The answers themselves are never written to the audit log.
  if (!existed || explicit) {
    await audit({
      actorId: g.session.userId,
      actorEmail: g.session.email,
      actorRole: g.session.role,
      action: "WRITE",
      resourceType: "ApplicationDraft",
      resourceId: d.id,
      ...networkContext(req),
      context: { event: "DRAFT_SAVED", kind: g.kind, step, created: !existed },
    });
  }
  return NextResponse.json({ updatedAt: d.updatedAt }, { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  const g = await guard(params.kind);
  if (!g.ok) return g.response;
  const r = await prisma.applicationDraft.deleteMany({ where: { userId: g.session.userId, kind: g.kind } });
  if (r.count > 0) {
    await audit({
      actorId: g.session.userId,
      actorEmail: g.session.email,
      actorRole: g.session.role,
      action: "DELETE",
      resourceType: "ApplicationDraft",
      ...networkContext(req),
      context: { event: "DRAFT_DELETED", kind: g.kind },
    });
  }
  return NextResponse.json({ ok: true });
}
