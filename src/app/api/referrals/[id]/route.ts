import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { CASE_STAFF_ROLES, canStaffAccessRegion } from "@/lib/adoption";
import { centreTypesFor } from "@/lib/referrals";
import { audit, networkContext } from "@/lib/compliance/audit";

const Schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("place"), facilityId: z.string().min(1).max(64) }),
  z.object({ action: z.literal("close"), note: z.string().trim().min(1).max(2000) }),
]);

// Place a referred child at a licensed centre, or close the referral.
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const g = await requireRole(CASE_STAFF_ROLES);
  if (!g.ok) return g.response;
  const session = g.session;
  const ref = await prisma.childReferral.findUnique({ where: { id: params.id } });
  if (!ref || !canStaffAccessRegion(session, ref.regionId)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Please check the form" }, { status: 400 });
  }
  const d = parsed.data;

  if (d.action === "place") {
    if (ref.status !== "OPEN") return NextResponse.json({ error: "The referral is not open" }, { status: 400 });
    // Only an active, licensed centre of the right type in the child's region.
    const centre = await prisma.facility.findFirst({
      where: {
        id: d.facilityId,
        regionId: ref.regionId,
        status: "ACTIVE",
        licenseType: { in: centreTypesFor(ref.careType) },
        // Current licence only: active and not past its expiry date.
        licenses: { some: { status: "ACTIVE", expiresAt: { gt: new Date() } } },
      },
      select: { id: true, name: true },
    });
    if (!centre) return NextResponse.json({ error: "Choose a licensed centre in the child's region" }, { status: 400 });
    await prisma.childReferral.update({
      where: { id: ref.id },
      data: { status: "PLACED", facilityId: centre.id, placedAt: new Date() },
    });
  } else {
    if (ref.status === "CLOSED") return NextResponse.json({ error: "Already closed" }, { status: 400 });
    await prisma.childReferral.update({
      where: { id: ref.id },
      data: { status: "CLOSED", closedAt: new Date(), note: [ref.note, `Closed: ${d.note}`].filter(Boolean).join("\n") },
    });
  }

  await audit({
    action: "DECISION",
    resourceType: "ChildReferral",
    resourceId: ref.id,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "PII",
    before: { status: ref.status },
    after: { status: d.action === "place" ? "PLACED" : "CLOSED" },
    ...networkContext(req),
    frameworks: ["NIST_AU-2"],
  });
  return NextResponse.json({ ok: true });
}
