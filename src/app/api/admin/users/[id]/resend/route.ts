import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { audit, networkContext } from "@/lib/compliance/audit";
import { findStaffUser, jsonError } from "@/lib/staff-users-server";

// ADMIN only: resend a pending invite. In this demo no email is sent; the
// invite date is reset and the action is audited.

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const g = await requireRole(["ADMIN"]);
  if (!g.ok) return g.response;
  const user = await findStaffUser(params.id);
  if (!user) return jsonError("User not found.", 404);
  if (user.status !== "INVITED") return jsonError("Only a pending invite can be resent.", 409);

  const invitedAt = new Date();
  await prisma.user.update({ where: { id: user.id }, data: { invitedAt, invitedById: g.session.userId } });
  await audit({
    action: "WRITE",
    resourceType: "User",
    resourceId: user.id,
    actorId: g.session.userId,
    actorEmail: g.session.email,
    actorRole: g.session.role,
    classification: "PII",
    after: { email: user.email, status: user.status },
    context: { op: "resend-invite" },
    ...networkContext(req),
    frameworks: ["AUDIT", "ACCESS"],
  });
  return NextResponse.json({ ok: true, email: user.email });
}
