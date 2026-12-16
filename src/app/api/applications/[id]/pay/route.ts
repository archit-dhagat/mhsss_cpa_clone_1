import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { fmtMoney } from "@/lib/format";
import { audit, networkContext } from "@/lib/compliance/audit";

// PCI SCOPE NOTE:
//   This endpoint receives ONLY a vault-issued token from the
//   browser; the raw PAN/CVV never reaches our servers.  Production
//   substitutes the placeholder chargeToken() call (lib/compliance/
//   pci.ts) with a vault HTTPS call from a PCI-attested worker.
// Provider pays the licence fee on their own application (mock payment).
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const g = await requireRole(["APPLICANT"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const app = await prisma.application.findFirst({
    where: { id: params.id, applicantId: session.userId },
    include: { license: true },
  });
  if (!app || !app.license) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (app.license.feePaidAt) {
    return NextResponse.json({ error: "Fee already paid" }, { status: 400 });
  }

  const now = new Date();
  await prisma.license.update({
    where: { id: app.license.id },
    data: { feePaidAt: now },
  });
  await prisma.application.update({
    where: { id: app.id },
    data: {
      feePaidAt: now,
      events: {
        create: {
          eventType: "NOTE",
          actorId: session.userId,
          note: `Licence fee paid (${fmtMoney(app.license.feeAmount)}) — mock payment processor`,
        },
      },
    },
  });

  // PCI DSS Req 10 — every payment event in the audit log.
  await audit({
    action: "WRITE",
    resourceType: "License",
    resourceId: app.license.id,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "PCI",
    severity: "INFO",
    before: { feePaidAt: null },
    after: { feePaidAt: now.toISOString(), feeAmount: app.license.feeAmount },
    context: { applicationId: app.id, note: "mock vault charge — token-based, no PAN" },
    ...networkContext(req),
    frameworks: ["PCI_DSS_10", "SOX_404_ITGC", "NIST_AU-2"],
  });

  return NextResponse.json({ ok: true });
}
