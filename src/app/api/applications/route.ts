import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

const Schema = z.object({
  licenseType: z.enum(["CCLC", "FCCLH"]),
  centerName: z.string().min(1),
  addressLine1: z.string().min(1),
  addressLine2: z.string().optional().default(""),
  city: z.string().min(1),
  state: z.string().min(1),
  zip: z.string().min(1),
  county: z.string().min(1),
  ownershipType: z.string().optional(),
  proposedCapacity: z.number().int().positive(),
  proposedAges: z.string().optional().default(""),
  hoursOfOperation: z.string().optional(),
  daysOfOperation: z.string().optional(),
  contactPhone: z.string().optional(),
  contactEmail: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input", issues: parsed.error.format() }, { status: 400 });
  }

  const a = await prisma.application.create({
    data: {
      applicantId: session.userId,
      licenseType: parsed.data.licenseType,
      centerName: parsed.data.centerName,
      addressLine1: parsed.data.addressLine1,
      addressLine2: parsed.data.addressLine2 || null,
      city: parsed.data.city,
      state: parsed.data.state,
      zip: parsed.data.zip,
      county: parsed.data.county,
      ownershipType: parsed.data.ownershipType,
      proposedCapacity: parsed.data.proposedCapacity,
      proposedAges: parsed.data.proposedAges,
      hoursOfOperation: parsed.data.hoursOfOperation,
      daysOfOperation: parsed.data.daysOfOperation,
      contactPhone: parsed.data.contactPhone,
      contactEmail: parsed.data.contactEmail,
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
