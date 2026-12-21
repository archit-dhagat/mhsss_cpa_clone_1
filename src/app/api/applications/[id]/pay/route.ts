import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { fmtMoney } from "@/lib/format";
import { getLicenceFee } from "@/lib/config";
import { feeState } from "@/lib/licensing";
import { audit, networkContext } from "@/lib/compliance/audit";

// Demo payment: no money moves and no card data is collected. In the live
// system the fee would be collected through a payment provider (MMG,
// PayOS) and this route would only record the provider's confirmation
// (see lib/compliance/pci.ts).
//
// The provider pays the licence fee on their own application once the
// assessment is complete (ASSESSMENT_COMPLETE or COMPLIANCE_NOTICE, latest
// assessment not failed), before the licence is issued. An issued licence
// that is still unpaid (older records) can also be paid here.
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const g = await requireRole(["APPLICANT"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const app = await prisma.application.findFirst({
    where: { id: params.id, applicantId: session.userId },
    include: {
      license: true,
      inspections: { where: { completedAt: { not: null } }, orderBy: { completedAt: "desc" }, take: 1, select: { outcome: true } },
    },
  });
  if (!app) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const state = feeState({ ...app, latestOutcome: app.inspections[0]?.outcome ?? null });
  if (state === "PAID") {
    return NextResponse.json({ error: "The licence fee has already been paid" }, { status: 400 });
  }
  if (state === "NOT_DUE") {
    return NextResponse.json({ error: "No fee is due on a revoked licence" }, { status: 400 });
  }
  if (state === "NOT_YET") {
    return NextResponse.json({ error: "The licence fee can be paid once the assessment is complete" }, { status: 400 });
  }

  const amount = app.license?.feeAmount ?? app.feeAmount ?? (await getLicenceFee(app.licenseType));
  const now = new Date();
  // Conditional update: two clicks at once still record one payment.
  const paid = await prisma.$transaction(async (tx) => {
    const r = await tx.application.updateMany({
      where: { id: app.id, feePaidAt: null },
      data: { feeAmount: amount, feePaidAt: now },
    });
    if (r.count === 0) return false;
    if (app.license) {
      await tx.license.update({ where: { id: app.license.id }, data: { feePaidAt: now } });
    }
    await tx.applicationEvent.create({
      data: {
        applicationId: app.id,
        eventType: "NOTE",
        actorId: session.userId,
        note: `Licence fee paid (${fmtMoney(amount)}), demo payment`,
      },
    });
    return true;
  });
  if (!paid) return NextResponse.json({ error: "The licence fee has already been paid" }, { status: 400 });

  // Every payment event goes to the audit log.
  await audit({
    action: "WRITE",
    resourceType: app.license ? "License" : "Application",
    resourceId: app.license?.id ?? app.id,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "CONFIDENTIAL",
    severity: "INFO",
    before: { feePaidAt: null },
    after: { feePaidAt: now.toISOString(), feeAmount: amount },
    context: { applicationId: app.id, note: "demo payment, no card data" },
    ...networkContext(req),
    frameworks: ["AUDIT"],
  });

  return NextResponse.json({ ok: true, feeAmount: amount, feePaidAt: now.toISOString() });
}
