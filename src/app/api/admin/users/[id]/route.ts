import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { audit, networkContext } from "@/lib/compliance/audit";
import { STAFF_ROLES, roleNeedsRegions } from "@/lib/staff-users";
import { auditImage, findStaffUser, jsonError, otherActiveAdmins, regionsExist } from "@/lib/staff-users-server";

// ADMIN only: maintain a staff account (role, regions, enable/disable) and
// cancel an invite. Only officer, inspector and administrator accounts can
// be changed here; providers and parents are out of scope (404).

const PatchSchema = z
  .object({
    role: z.enum(STAFF_ROLES).optional(),
    regionIds: z.array(z.string().max(8)).max(20).optional(),
    /** ACTIVE = re-enable (an invite never accepted goes back to INVITED). */
    status: z.enum(["ACTIVE", "DISABLED"]).optional(),
  })
  .refine((b) => b.role !== undefined || b.regionIds !== undefined || b.status !== undefined);

type Ctx = { params: { id: string } };

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const g = await requireRole(["ADMIN"]);
  if (!g.ok) return g.response;
  const parsed = PatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError("Invalid input.", 400);

  const before = await findStaffUser(params.id);
  if (!before) return jsonError("User not found.", 404);
  const body = parsed.data;
  const self = before.id === g.session.userId;

  const role = body.role ?? before.role;
  const regionIds = roleNeedsRegions(role)
    ? Array.from(new Set(body.regionIds ?? before.coverageRegions.map((r) => r.id)))
    : [];
  let status = before.status;
  if (body.status === "DISABLED") status = "DISABLED";
  if (body.status === "ACTIVE" && before.status === "DISABLED") status = before.invitedAt ? "INVITED" : "ACTIVE";

  const losesAdmin = before.role === "ADMIN" && before.status === "ACTIVE" && (role !== "ADMIN" || status !== "ACTIVE");
  if (losesAdmin && self) return jsonError("You cannot remove your own administrator access.", 409);
  if (losesAdmin && (await otherActiveAdmins(before.id)) === 0) {
    return jsonError("There must be at least one active administrator.", 409);
  }
  if (roleNeedsRegions(role) && regionIds.length === 0) return jsonError("Choose at least one region.", 400);
  if (!(await regionsExist(regionIds))) return jsonError("Unknown region.", 400);

  await prisma.user.update({
    where: { id: before.id },
    data: {
      role,
      status,
      coverageRegions: { set: regionIds.map((rid) => ({ id: rid })) },
    },
  });
  const after = await findStaffUser(before.id);

  await audit({
    action: "WRITE",
    resourceType: "User",
    resourceId: before.id,
    actorId: g.session.userId,
    actorEmail: g.session.email,
    actorRole: g.session.role,
    classification: "PII",
    severity: role !== before.role || status !== before.status ? "WARN" : "INFO",
    before: auditImage(before),
    after: after ? auditImage(after) : null,
    context: { op: body.status ? (status === "DISABLED" ? "disable" : "enable") : "update" },
    ...networkContext(req),
    frameworks: ["AUDIT", "ACCESS"],
  });
  return NextResponse.json({ ok: true, status });
}

/** Cancel an invite: delete the account if nothing refers to it, else disable it. */
export async function DELETE(req: NextRequest, { params }: Ctx) {
  const g = await requireRole(["ADMIN"]);
  if (!g.ok) return g.response;
  const before = await findStaffUser(params.id);
  if (!before) return jsonError("User not found.", 404);
  if (before.status !== "INVITED") return jsonError("Only a pending invite can be cancelled.", 409);

  const counts = await prisma.user.findUnique({
    where: { id: before.id },
    select: {
      _count: {
        select: {
          applications: true,
          reviewedApplications: true,
          inspectionsAssigned: true,
          facilitiesOwned: true,
          events: true,
          backgroundChecks: true,
          capsApplications: true,
          applicationDrafts: true,
          adverseActionsIssued: true,
        },
      },
    },
  });
  const linked = counts ? Object.values(counts._count).some((n) => n > 0) : true;

  let outcome: "deleted" | "disabled" = "disabled";
  if (!linked) {
    try {
      await prisma.user.delete({ where: { id: before.id } });
      outcome = "deleted";
    } catch {
      // A reference the counts above do not cover: keep the row, disable it.
    }
  }
  if (outcome === "disabled") {
    await prisma.user.update({ where: { id: before.id }, data: { status: "DISABLED" } });
  }

  await audit({
    action: outcome === "deleted" ? "DELETE" : "WRITE",
    resourceType: "User",
    resourceId: before.id,
    actorId: g.session.userId,
    actorEmail: g.session.email,
    actorRole: g.session.role,
    classification: "PII",
    before: auditImage(before),
    after: outcome === "deleted" ? null : { ...auditImage(before), status: "DISABLED" },
    context: { op: "cancel-invite", outcome },
    ...networkContext(req),
    frameworks: ["AUDIT", "ACCESS"],
  });
  return NextResponse.json({ ok: true, outcome });
}
