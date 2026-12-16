import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { calcLicenseFee, generateLicenseNumber } from "@/lib/format";
import type { LicenseType } from "@/lib/documents";

export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  if (session.role === "APPLICANT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const app = await prisma.application.findUnique({ where: { id: params.id } });
  if (!app) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (app.status !== "INSPECTION_COMPLETE") {
    return NextResponse.json(
      { error: "Application must be at INSPECTION_COMPLETE before issuance" },
      { status: 400 }
    );
  }

  // Materialize a Facility (if not already linked) and a License.
  let facilityId = app.facilityId;
  if (!facilityId) {
    const facility = await prisma.facility.create({
      data: {
        name: app.centerName,
        licenseType: app.licenseType,
        addressLine1: app.addressLine1,
        addressLine2: app.addressLine2,
        city: app.city,
        state: app.state,
        zip: app.zip,
        county: app.county,
        capacity: app.proposedCapacity,
        ages: app.proposedAges,
        phone: app.contactPhone,
        email: app.contactEmail,
        status: "ACTIVE",
        ownerId: app.applicantId,
      },
    });
    facilityId = facility.id;
  } else {
    await prisma.facility.update({
      where: { id: facilityId },
      data: { status: "ACTIVE" },
    });
  }

  const fee = calcLicenseFee(app.licenseType as LicenseType, app.proposedCapacity);
  const issuedAt = new Date();
  const expiresAt = new Date(issuedAt);
  expiresAt.setFullYear(expiresAt.getFullYear() + 1);

  const license = await prisma.license.create({
    data: {
      facilityId,
      applicationId: app.id,
      licenseNumber: generateLicenseNumber(app.licenseType as LicenseType),
      licenseType: app.licenseType,
      capacity: app.proposedCapacity,
      issuedAt,
      expiresAt,
      feeAmount: fee,
      status: "ACTIVE",
    },
  });

  await prisma.application.update({
    where: { id: app.id },
    data: {
      status: "LICENSE_ISSUED",
      facilityId,
      decidedAt: issuedAt,
      feeAmount: fee,
      events: {
        create: {
          eventType: "LICENSE_ISSUED",
          fromStatus: "INSPECTION_COMPLETE",
          toStatus: "LICENSE_ISSUED",
          actorId: session.userId,
          note: `License ${license.licenseNumber} issued. Annual fee $${fee.toFixed(0)} due within 30 days.`,
        },
      },
    },
  });

  return NextResponse.json({ ok: true, licenseNumber: license.licenseNumber });
}
