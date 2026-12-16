import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { canAccessRegion } from "@/lib/scope";
import { issueLicence, LicensingError } from "@/lib/licensing";
import { audit, networkContext } from "@/lib/compliance/audit";

const Schema = z
  .object({ kind: z.enum(["FULL", "PROVISIONAL"]).default("FULL") })
  .default({ kind: "FULL" });

// The only way to reach LICENSED / PROVISIONAL: creates (or upgrades) the
// License record with a CPA-… number. CPA licensing officer (own region)
// or admin.
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const g = await requireRole(["REGULATOR", "ADMIN"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const raw = await req.text().catch(() => "");
  let body: unknown = undefined;
  if (raw.trim()) {
    try {
      body = JSON.parse(raw);
    } catch {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
  }
  const parsed = Schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const app = await prisma.application.findUnique({ where: { id: params.id }, select: { id: true, regionId: true } });
  if (!app || !canAccessRegion(session, app.regionId)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  try {
    const result = await issueLicence(app.id, parsed.data.kind, session.userId);
    await audit({
      action: "DECISION",
      resourceType: "License",
      resourceId: app.id,
      actorId: session.userId,
      actorEmail: session.email,
      actorRole: session.role,
      classification: "INTERNAL",
      after: { licenseNumber: result.licenseNumber, provisional: result.provisional },
      ...networkContext(req),
      frameworks: ["NIST_AU-2", "SOC2_CC7.2"],
    });
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    if (e instanceof LicensingError) {
      return NextResponse.json({ error: e.message }, { status: e.status });
    }
    throw e;
  }
}
