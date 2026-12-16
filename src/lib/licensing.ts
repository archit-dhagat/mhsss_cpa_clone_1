// Server-only: imports Prisma. Licence issuance, licence-number sequence
// and the record side effects of status changes. Do not import from client
// components.
import type { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { getConfigNumber, getLicenceFee } from "./config";
import { fmtMoney, formatLicenceNumber } from "./format";
import { LICENCE_TYPE_CODE, findRegion, normaliseLicenceType } from "./guyana";
import { APP_STATUS_LABEL, humanStatus, type AppStatus } from "./statuses";

type Tx = Prisma.TransactionClient;

export class LicensingError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

/**
 * Atomically take the next sequence number for (licence type, region).
 * INSERT … ON CONFLICT … RETURNING is a single statement, so concurrent
 * issuances in the same region never receive the same number.
 */
export async function nextLicenceSequence(tx: Tx, licenseType: string, regionId: string): Promise<number> {
  const t = normaliseLicenceType(licenseType);
  if (!t) throw new LicensingError("Unknown licence type", 400);
  const typeCode = LICENCE_TYPE_CODE[t];
  const id = `${typeCode}-${regionId}`;
  const rows = await tx.$queryRaw<{ lastValue: number }[]>`
    INSERT INTO "LicenceSequence" ("id", "typeCode", "regionId", "lastValue", "updatedAt")
    VALUES (${id}, ${typeCode}, ${regionId}, 1, NOW())
    ON CONFLICT ("id") DO UPDATE
      SET "lastValue" = "LicenceSequence"."lastValue" + 1, "updatedAt" = NOW()
    RETURNING "lastValue"`;
  return Number(rows[0].lastValue);
}

export async function generateLicenceNumber(tx: Tx, licenseType: string, regionId: string): Promise<string> {
  const seq = await nextLicenceSequence(tx, licenseType, regionId);
  return formatLicenceNumber(licenseType, regionId, seq);
}

function addMonths(d: Date, months: number): Date {
  const r = new Date(d);
  r.setMonth(r.getMonth() + months);
  return r;
}

export interface IssueResult {
  licenseNumber: string;
  provisional: boolean;
  expiresAt: Date;
  feeAmount: number;
  upgraded: boolean;
}

/**
 * Issue a full (LICENSED, 12 months) or provisional (PROVISIONAL, ≤3
 * months) licence. This is the only code path that moves an application
 * to LICENSED or PROVISIONAL, and it always creates or updates the
 * License record in the same transaction.
 *
 * Rules:
 *  - full: application must be ASSESSMENT_COMPLETE
 *  - provisional: ASSESSMENT_COMPLETE or COMPLIANCE_NOTICE
 *  - the latest completed assessment must exist and must not be FAILED
 *  - an existing provisional licence is upgraded in place (same number)
 */
export async function issueLicence(
  applicationId: string,
  kind: "FULL" | "PROVISIONAL",
  actorId: string
): Promise<IssueResult> {
  const app = await prisma.application.findUnique({
    where: { id: applicationId },
    include: {
      license: true,
      inspections: { where: { completedAt: { not: null } }, orderBy: { completedAt: "desc" }, take: 1 },
    },
  });
  if (!app) throw new LicensingError("Not found", 404);

  const allowedFrom: AppStatus[] =
    kind === "FULL" ? ["ASSESSMENT_COMPLETE"] : ["ASSESSMENT_COMPLETE", "COMPLIANCE_NOTICE"];
  if (!allowedFrom.includes(app.status as AppStatus)) {
    throw new LicensingError(
      `A ${kind === "FULL" ? "licence" : "provisional licence"} can only be issued at ${allowedFrom
        .map((st) => `"${APP_STATUS_LABEL[st]}"`)
        .join(" or ")}. This application is "${APP_STATUS_LABEL[app.status as AppStatus] ?? humanStatus(app.status)}".`,
      400
    );
  }
  const latest = app.inspections[0];
  if (!latest) throw new LicensingError("No completed assessment on record", 400);
  if (latest.outcome === "FAILED") {
    throw new LicensingError("The latest assessment failed; a licence cannot be issued", 400);
  }
  if (app.license && (!app.license.provisional || kind === "PROVISIONAL")) {
    throw new LicensingError("A licence already exists for this application", 409);
  }

  const validityMonths = await getConfigNumber("LICENCE", "VALIDITY_MONTHS");
  const provisionalMonths = await getConfigNumber("LICENCE", "PROVISIONAL_MAX_MONTHS");
  const fee = app.license ? app.license.feeAmount : await getLicenceFee(app.licenseType);
  const issuedAt = new Date();
  const expiresAt = addMonths(issuedAt, kind === "FULL" ? validityMonths : provisionalMonths);
  const toStatus: AppStatus = kind === "FULL" ? "LICENSED" : "PROVISIONAL";
  const region = findRegion(app.regionId);

  return prisma.$transaction(async (tx) => {
    // Facility: create from the application, or re-activate the linked one.
    let facilityId = app.facilityId;
    if (!facilityId) {
      const facility = await tx.facility.create({
        data: {
          name: app.centerName,
          licenseType: app.licenseType,
          addressLine1: app.addressLine1,
          addressLine2: app.addressLine2,
          city: app.city,
          state: region ? `Region ${region.number}` : app.state,
          zip: app.zip,
          county: region ? region.name : app.county,
          regionId: app.regionId,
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
      await tx.facility.update({ where: { id: facilityId }, data: { status: "ACTIVE" } });
    }

    let licenseNumber: string;
    let upgraded = false;
    if (app.license) {
      // Provisional → full: keep the number, extend validity.
      const l = await tx.license.update({
        where: { id: app.license.id },
        data: { provisional: false, status: "ACTIVE", issuedAt, expiresAt, capacity: app.proposedCapacity },
      });
      licenseNumber = l.licenseNumber;
      upgraded = true;
    } else {
      licenseNumber = await generateLicenceNumber(tx, app.licenseType, app.regionId);
      await tx.license.create({
        data: {
          facilityId,
          applicationId: app.id,
          licenseNumber,
          licenseType: app.licenseType,
          capacity: app.proposedCapacity,
          issuedAt,
          expiresAt,
          feeAmount: fee,
          status: "ACTIVE",
          provisional: kind === "PROVISIONAL",
        },
      });
    }

    await tx.application.update({
      where: { id: app.id },
      data: {
        status: toStatus,
        facilityId,
        decidedAt: issuedAt,
        feeAmount: fee,
        events: {
          create: {
            eventType: "LICENSE_ISSUED",
            fromStatus: app.status,
            toStatus,
            actorId,
            note:
              kind === "FULL"
                ? `Licence ${licenseNumber} issued for ${validityMonths} months.${upgraded ? "" : ` Annual fee ${fmtMoney(fee)} due within 30 days.`}`
                : `Provisional licence ${licenseNumber} issued for up to ${provisionalMonths} months.`,
          },
        },
      },
    });

    return { licenseNumber, provisional: kind === "PROVISIONAL", expiresAt, feeAmount: fee, upgraded };
  });
}

/**
 * Keep License and Facility in step with terminal application statuses
 * set through the generic transition endpoint.
 */
export async function applyStatusSideEffects(tx: Tx, applicationId: string, to: AppStatus): Promise<void> {
  if (to !== "REVOKED" && to !== "REFUSED") return;
  const app = await tx.application.findUnique({ where: { id: applicationId }, include: { license: true } });
  if (!app) return;
  if (!app.license) return;
  await tx.license.update({ where: { id: app.license.id }, data: { status: "REVOKED" } });
  if (app.facilityId) {
    // Only close the facility if no other active licence keeps it open.
    const otherActive = await tx.license.count({
      where: { facilityId: app.facilityId, status: "ACTIVE", applicationId: { not: app.id } },
    });
    if (otherActive === 0) {
      await tx.facility.update({ where: { id: app.facilityId }, data: { status: "CLOSED" } });
    }
  }
}

/** Create the pending Fire Service + public health checks (idempotent). */
export async function openExternalChecks(tx: Tx, applicationId: string): Promise<void> {
  for (const agency of ["FIRE_SERVICE", "PUBLIC_HEALTH"] as const) {
    await tx.externalCheck.upsert({
      where: { applicationId_agency: { applicationId, agency } },
      create: { applicationId, agency, status: "PENDING" },
      update: {},
    });
  }
}
