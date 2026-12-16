import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import {
  canTransition,
  computeAward,
  effectiveStatus,
  normaliseSubsidyStatus,
  SUBSIDY_ACTION_TARGET,
  SUBSIDY_STATUS_LABEL,
} from "@/lib/subsidy";
import { canDecideCase, findLicensedCentre, getSubsidyTerms } from "@/lib/subsidy-server";
import { audit, networkContext } from "@/lib/compliance/audit";

const Schema = z
  .object({
    action: z.enum(["START_REVIEW", "APPROVE", "DECLINE", "END"]),
    reason: z.string().trim().max(1000).optional(),
  })
  .refine((v) => v.action !== "DECLINE" || (v.reason && v.reason.length >= 3), {
    message: "A reason is required to decline",
    path: ["reason"],
  });

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  // CPA officers (in the centre's region) and admins only.
  const g = await requireRole(["REGULATOR", "ADMIN"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    const reasonMissing = parsed.error.issues.some((i) => i.path[0] === "reason");
    return NextResponse.json({ error: reasonMissing ? "Give a reason." : "Invalid input" }, { status: 400 });
  }
  const { action, reason } = parsed.data;

  const c = await prisma.capsApplication.findUnique({
    where: { id: params.id },
    include: { chosenFacility: { select: { id: true, regionId: true } }, _count: { select: { children: true } } },
  });
  // Out of region looks the same as missing (no existence leak).
  if (!c || !canDecideCase(session, c.chosenFacility?.regionId)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const from = normaliseSubsidyStatus(c.status);
  const to = SUBSIDY_ACTION_TARGET[action];
  if (!canTransition(from, to)) {
    return NextResponse.json(
      { error: `Cannot move a case from ${SUBSIDY_STATUS_LABEL[from]} to ${SUBSIDY_STATUS_LABEL[to]}.` },
      { status: 409 }
    );
  }

  const now = new Date();
  const data: Record<string, unknown> = { status: to };

  if (action === "START_REVIEW") {
    data.reviewStartedAt = now;
  }

  if (action === "APPROVE") {
    if (!c.chosenFacility || !(await findLicensedCentre(c.chosenFacility.id))) {
      return NextResponse.json({ error: "The chosen centre no longer holds an active licence." }, { status: 409 });
    }
    if (c._count.children < 1) {
      return NextResponse.json({ error: "No children on this case." }, { status: 409 });
    }
    // No two awards running at once for the same family.
    const others = await prisma.capsApplication.findMany({
      where: { applicantId: c.applicantId, status: "APPROVED", id: { not: c.id } },
      select: { status: true, periodEnd: true },
    });
    const running = others.filter((o) => effectiveStatus(o, now) === "APPROVED");
    // A renewal starts the day after the current award ends.
    const latestEnd = running.reduce<Date | null>(
      (acc, o) => (o.periodEnd && (!acc || o.periodEnd > acc) ? o.periodEnd : acc),
      null
    );
    const start = latestEnd && latestEnd > now ? new Date(latestEnd.getTime() + 86400000) : now;
    const terms = await getSubsidyTerms();
    const award = computeAward(c._count.children, start, terms.perChild, terms.months);
    Object.assign(data, {
      decidedAt: now,
      decidedById: session.userId,
      reviewStartedAt: c.reviewStartedAt ?? now,
      awardPerChildGyd: award.perChild,
      awardTotalGyd: award.total,
      periodStart: award.start,
      periodEnd: award.end,
      certifiedUntil: award.end,
      reviewerNotes: reason || c.reviewerNotes,
    });
  }

  if (action === "DECLINE") {
    Object.assign(data, {
      decidedAt: now,
      decidedById: session.userId,
      reviewStartedAt: c.reviewStartedAt ?? now,
      declineReason: reason,
    });
  }

  if (action === "END") {
    Object.assign(data, { endedAt: now, reviewerNotes: reason || c.reviewerNotes });
    if (c.periodEnd && c.periodEnd > now) data.periodEnd = now;
  }

  // Compare-and-set on the status we validated, so a double click or a
  // second officer cannot apply the same decision twice.
  const res = await prisma.capsApplication.updateMany({ where: { id: c.id, status: c.status }, data });
  if (res.count !== 1) {
    return NextResponse.json({ error: "This case was changed by someone else. Reload and try again." }, { status: 409 });
  }

  await audit({
    action: "DECISION",
    resourceType: "CapsApplication",
    resourceId: c.id,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "PII",
    before: { status: from },
    after: { status: to, ...(typeof data.awardTotalGyd === "number" ? { awardTotalGyd: data.awardTotalGyd } : {}) },
    context: { caseNumber: c.caseNumber },
    ...networkContext(req),
    frameworks: ["AUDIT"],
  });

  return NextResponse.json({ ok: true, status: to });
}
