// Server-only: loads the officer work queue in the session's region scope.
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import type { SessionPayload } from "@/lib/session";
import { applicationScope } from "@/lib/scope";
import { findRegion, licenceTypeLabel } from "@/lib/guyana";
import { expiryText, licenceState } from "@/lib/licence-status";
import type { QueueRow } from "@/components/staff/WorkQueue";

export async function loadQueue(session: SessionPayload, where: Prisma.ApplicationWhereInput = {}): Promise<QueueRow[]> {
  const apps = await prisma.application.findMany({
    where: { ...applicationScope(session), status: { not: "DRAFT" }, ...where },
    orderBy: [{ updatedAt: "desc" }],
    include: {
      applicant: { select: { name: true } },
      license: { select: { status: true, provisional: true, expiresAt: true } },
    },
  });
  return apps.map((a) => {
    let licenceNote: QueueRow["licenceNote"] = null;
    if (a.license) {
      const st = licenceState(a.license);
      if (st === "EXPIRED") licenceNote = { text: "Licence expired", expired: true };
      else if (a.license.provisional && a.license.status === "ACTIVE") licenceNote = { text: expiryText(a.license.expiresAt), expired: false };
    }
    return {
      id: a.id,
      caseNumber: a.caseNumber,
      centre: a.centerName,
      provider: a.applicant.name,
      type: licenceTypeLabel(a.licenseType),
      regionId: a.regionId,
      regionNumber: findRegion(a.regionId)?.number ?? 0,
      status: a.status,
      updatedAt: a.updatedAt.toISOString(),
      licenceNote,
    };
  });
}

/** Map a legacy ?status=CODE link to a WorkQueue chip id. */
export function groupForStatus(status: string | undefined): string {
  if (!status) return "all";
  const map: Record<string, string> = {
    SUBMITTED: "new",
    UNDER_REVIEW: "review",
    DOCS_REQUESTED: "review",
    EXTERNAL_CHECKS: "checks",
    REGISTERED: "assessment",
    ASSESSMENT_SCHEDULED: "assessment",
    ASSESSMENT_COMPLETE: "assessment",
    COMPLIANCE_NOTICE: "assessment",
    PROVISIONAL: "provisional",
    LICENSED: "licensed",
    REFUSED: "closed",
    REVOKED: "closed",
    WITHDRAWN: "closed",
  };
  return map[status] ?? (["new", "review", "checks", "assessment", "provisional", "licensed", "closed"].includes(status) ? status : "all");
}
