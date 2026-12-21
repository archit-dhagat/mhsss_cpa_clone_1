// Server-only: imports Prisma. Licence issuance, licence-number sequence
// and the record side effects of status changes. Do not import from client
// components.
import type { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { getConfigNumber, getLicenceFee } from "./config";
import { formatLicenceNumber } from "./format";
import { LICENCE_TYPE_CODE, findRegion, normaliseLicenceType } from "./guyana";
import { requiredDocs } from "./documents";
import { licenceExpiry } from "./licence-status";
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

// ─────────────── Issue gate and licence fee (pure, unit-tested) ───────────────

export interface DocLike {
  kind: string;
  status: string;
  uploadedAt: Date | string;
}

/**
 * Labels of the required documents for this licence type that are not
 * accepted. Per required kind, the most recent upload counts: a newer file
 * waiting for review replaces an older accepted one.
 */
export function unacceptedRequiredDocs(licenseType: string, documents: DocLike[]): string[] {
  const latest = new Map<string, DocLike>();
  for (const d of documents) {
    const cur = latest.get(d.kind);
    if (!cur || new Date(d.uploadedAt).getTime() >= new Date(cur.uploadedAt).getTime()) latest.set(d.kind, d);
  }
  return requiredDocs(normaliseLicenceType(licenseType) ?? licenseType)
    .filter((k) => latest.get(k.code)?.status !== "ACCEPTED")
    .map((k) => k.label);
}

/** Statuses at which the provider can pay the licence fee before a licence exists. */
export const FEE_PAYABLE_STATUSES: AppStatus[] = ["ASSESSMENT_COMPLETE", "COMPLIANCE_NOTICE"];

/** PAID · DUE (payable now) · NOT_YET (assessment not complete) · NOT_DUE (revoked licence). */
export type FeeState = "PAID" | "DUE" | "NOT_YET" | "NOT_DUE";

export interface FeeLike {
  status: string;
  feePaidAt: Date | string | null;
  license?: { feePaidAt: Date | string | null; status: string } | null;
  /** Outcome of the latest completed assessment, if any. */
  latestOutcome?: string | null;
}

export function feePaidOn(app: Pick<FeeLike, "feePaidAt" | "license">): Date | null {
  const d = app.feePaidAt ?? app.license?.feePaidAt ?? null;
  return d ? new Date(d) : null;
}

export function feeState(app: FeeLike): FeeState {
  if (feePaidOn(app)) return "PAID";
  if (app.license) return app.license.status === "REVOKED" ? "NOT_DUE" : "DUE";
  if (FEE_PAYABLE_STATUSES.includes(app.status as AppStatus) && app.latestOutcome !== "FAILED") return "DUE";
  return "NOT_YET";
}

/** Plain-words reasons a licence cannot be issued yet (documents, fee). Empty when clear. */
export function issueBlockers(app: FeeLike & { licenseType: string; documents: DocLike[] }): string[] {
  const out: string[] = [];
  const docs = unacceptedRequiredDocs(app.licenseType, app.documents);
  if (docs.length === 1) out.push(`1 document is not yet accepted: ${docs[0]}.`);
  else if (docs.length > 1) out.push(`${docs.length} documents are not yet accepted: ${docs.join(", ")}.`);
  if (!feePaidOn(app)) out.push("The licence fee has not been paid.");
  return out;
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
 *  - every required document is accepted and the licence fee is paid
 *    (a fee paid at provisional issue covers the upgrade)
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
      documents: { select: { kind: true, status: true, uploadedAt: true } },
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
  const blockers = issueBlockers({ ...app, latestOutcome: latest.outcome });
  if (blockers.length) throw new LicensingError(blockers.join(" "), 400);
  const paidAt = feePaidOn(app);

  const validityMonths = await getConfigNumber("LICENCE", "VALIDITY_MONTHS");
  const provisionalMonths = await getConfigNumber("LICENCE", "PROVISIONAL_MAX_MONTHS");
  const fee = app.license ? app.license.feeAmount : app.feeAmount ?? (await getLicenceFee(app.licenseType));
  const issuedAt = new Date();
  const expiresAt = licenceExpiry(issuedAt, kind, { validityMonths, provisionalMonths });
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
        data: { provisional: false, status: "ACTIVE", issuedAt, expiresAt, capacity: app.proposedCapacity, feePaidAt: paidAt },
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
          feePaidAt: paidAt,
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
        feePaidAt: paidAt,
        events: {
          create: {
            eventType: "LICENSE_ISSUED",
            fromStatus: app.status,
            toStatus,
            actorId,
            note:
              kind === "FULL"
                ? `Licence ${licenseNumber} issued for ${validityMonths} months.`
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
