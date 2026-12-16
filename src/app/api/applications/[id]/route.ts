import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { findRegion, normaliseLicenceType } from "@/lib/guyana";

// Provider edits their own DRAFT application. Owner only; any other status
// is refused (submitted applications change through the officer flow).
const Schema = z
  .object({
    licenseType: z.string().min(1),
    centerName: z.string().min(1).max(160),
    addressLine1: z.string().min(1).max(200),
    addressLine2: z.string().max(200).nullable(),
    city: z.string().min(1).max(120),
    regionId: z.string(),
    ownershipType: z.string().max(40).nullable(),
    proposedCapacity: z.number().int().positive().max(1000),
    proposedAges: z.string().max(200),
    hoursOfOperation: z.string().max(80).nullable(),
    daysOfOperation: z.string().max(80).nullable(),
    contactPhone: z.string().max(40).nullable(),
    contactEmail: z.string().max(160).nullable(),
  })
  .partial()
  .strict();

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const g = await requireRole(["APPLICANT"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", issues: parsed.error.format() }, { status: 400 });
  }

  const app = await prisma.application.findFirst({
    where: { id: params.id, applicantId: session.userId },
    select: { id: true, status: true },
  });
  if (!app) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (app.status !== "DRAFT") {
    return NextResponse.json({ error: "Only a draft application can be edited" }, { status: 400 });
  }

  const { licenseType: rawType, regionId, ...rest } = parsed.data;
  const data: Record<string, unknown> = { ...rest };
  if (rawType !== undefined) {
    const t = normaliseLicenceType(rawType);
    if (!t) return NextResponse.json({ error: "Unknown licence type" }, { status: 400 });
    data.licenseType = t;
  }
  if (regionId !== undefined) {
    const region = findRegion(regionId);
    if (!region) return NextResponse.json({ error: "Region is required (Region 1–10)" }, { status: 400 });
    data.regionId = region.id;
    data.state = `Region ${region.number}`;
    data.county = region.name;
  }

  const updated = await prisma.application.update({ where: { id: app.id }, data, select: { id: true, updatedAt: true } });
  return NextResponse.json({ ok: true, id: updated.id });
}
