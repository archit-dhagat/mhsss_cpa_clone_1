import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { audit, networkContext } from "@/lib/compliance/audit";
import { STAFF_ROLES, roleNeedsRegions } from "@/lib/staff-users";
import { auditImage, findStaffUser, jsonError, regionsExist, unusablePasswordHash } from "@/lib/staff-users-server";

// ADMIN only: invite a new staff account. No email is sent in this demo;
// the account is created in the INVITED state and cannot sign in.

const Schema = z.object({
  email: z.string().trim().toLowerCase().email().max(160),
  name: z.string().trim().min(2).max(120),
  role: z.enum(STAFF_ROLES),
  regionIds: z.array(z.string().max(8)).max(20).default([]),
});

export async function POST(req: NextRequest) {
  const g = await requireRole(["ADMIN"]);
  if (!g.ok) return g.response;
  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError("Check the email, name and role.", 400);
  const { email, name, role } = parsed.data;
  const regionIds = roleNeedsRegions(role) ? Array.from(new Set(parsed.data.regionIds)) : [];

  if (roleNeedsRegions(role) && regionIds.length === 0) return jsonError("Choose at least one region.", 400);
  if (!(await regionsExist(regionIds))) return jsonError("Unknown region.", 400);

  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) return jsonError("An account with this email already exists.", 409);

  let id: string;
  try {
    const created = await prisma.user.create({
      data: {
        email,
        name,
        role,
        status: "INVITED",
        invitedAt: new Date(),
        invitedById: g.session.userId,
        passwordHash: await unusablePasswordHash(),
        coverageRegions: { connect: regionIds.map((rid) => ({ id: rid })) },
      },
      select: { id: true },
    });
    id = created.id;
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return jsonError("An account with this email already exists.", 409);
    }
    throw err;
  }

  const user = await findStaffUser(id);
  await audit({
    action: "WRITE",
    resourceType: "User",
    resourceId: id,
    actorId: g.session.userId,
    actorEmail: g.session.email,
    actorRole: g.session.role,
    classification: "PII",
    after: user ? auditImage(user) : null,
    context: { op: "invite" },
    ...networkContext(req),
    frameworks: ["AUDIT", "ACCESS"],
  });
  return NextResponse.json({ ok: true, id, email }, { status: 201 });
}
