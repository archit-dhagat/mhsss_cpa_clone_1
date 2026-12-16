import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { findRegion, normaliseLicenceType, parseRegion } from "@/lib/guyana";

const Schema = z.object({
  // DAY_CARE | NIGHT_CARE | HOME_BASED (legacy CCLC / FCCLH are mapped)
  licenseType: z.string().min(1),
  centerName: z.string().min(1),
  addressLine1: z.string().min(1),
  addressLine2: z.string().optional().default(""),
  city: z.string().min(1),
  // Region: explicit id ("R4"), or parsed from the legacy county/state text.
  regionId: z.string().optional(),
  state: z.string().optional().default(""),
  zip: z.string().optional().default(""),
  county: z.string().optional().default(""),
  ownershipType: z.string().optional(),
  proposedCapacity: z.number().int().positive(),
  proposedAges: z.string().optional().default(""),
  hoursOfOperation: z.string().optional(),
  daysOfOperation: z.string().optional(),
  contactPhone: z.string().optional(),
  contactEmail: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const g = await requireRole(["APPLICANT", "ADMIN"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", issues: parsed.error.format() }, { status: 400 });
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
    return NextResponse.json(
      { error: "Region is required (Region 1–10)" },
      { status: 400 }
    );
  }

  const a = await prisma.application.create({
    data: {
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
  });
  return NextResponse.json({ id: a.id });
}
