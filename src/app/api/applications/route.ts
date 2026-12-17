import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { nextCaseNumber } from "@/lib/case-number";
import { findRegion, normaliseLicenceType, parseRegion } from "@/lib/guyana";

const Schema = z.object({
  // DAY_CARE | NIGHT_CARE | HOME_BASED (legacy CCLC / FCCLH are mapped)
  licenseType: z.string().min(1).max(40),
  centerName: z.string().min(1).max(160),
  addressLine1: z.string().min(1).max(200),
  addressLine2: z.string().max(200).optional().default(""),
  city: z.string().min(1).max(120),
  // Region: explicit id ("R4"), or parsed from the legacy county/state text.
  regionId: z.string().max(8).optional(),
  state: z.string().max(80).optional().default(""),
  zip: z.string().max(20).optional().default(""),
  county: z.string().max(80).optional().default(""),
  ownershipType: z.string().max(40).optional(),
  proposedCapacity: z.number().int().positive().max(1000),
  proposedAges: z.string().max(200).optional().default(""),
  hoursOfOperation: z.string().max(80).optional(),
  daysOfOperation: z.string().max(80).optional(),
  contactPhone: z.string().max(40).optional(),
  contactEmail: z.string().max(160).optional(),
});

export async function POST(req: NextRequest) {
  const g = await requireRole(["APPLICANT", "ADMIN"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", issues: parsed.error.flatten().fieldErrors }, { status: 400 });
  }
  const d = parsed.data;

  const licenseType = normaliseLicenceType(d.licenseType);
  if (!licenseType) {
    return NextResponse.json({ error: "Unknown licence type" }, { status: 400 });
  }

  // Region: explicit → typed in county/state box → provider's home region.
  const region =
    findRegion(d.regionId) ?? parseRegion(d.county) ?? parseRegion(d.state) ?? findRegion(session.regionId);
  if (!region) {
    return NextResponse.json({ error: "Region is required (Region 1–10)" }, { status: 400 });
  }

  const a = await prisma.$transaction(async (tx) =>
    tx.application.create({
      data: {
        caseNumber: await nextCaseNumber(tx, "LC"),
        applicantId: session.userId,
        licenseType,
        centerName: d.centerName,
        addressLine1: d.addressLine1,
        addressLine2: d.addressLine2 || null,
        city: d.city,
        regionId: region.id,
        state: `Region ${region.number}`,
        zip: d.zip,
        county: region.name,
        ownershipType: d.ownershipType,
        proposedCapacity: d.proposedCapacity,
        proposedAges: d.proposedAges,
        hoursOfOperation: d.hoursOfOperation,
        daysOfOperation: d.daysOfOperation,
        contactPhone: d.contactPhone,
        contactEmail: d.contactEmail,
        status: "DRAFT",
        events: {
          create: {
            eventType: "STATUS_CHANGE",
            toStatus: "DRAFT",
            actorId: session.userId,
            note: "Application started",
          },
        },
      },
    }),
  );
  return NextResponse.json({ id: a.id, caseNumber: a.caseNumber });
}
