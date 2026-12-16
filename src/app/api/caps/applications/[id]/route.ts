import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { effectiveStatus } from "@/lib/subsidy";
import { subsidyScope } from "@/lib/subsidy-server";

// One subsidy case: the parent who applied, an officer covering the chosen
// centre's region, or an admin. Anyone else gets 404 (no existence leak).
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const g = await requireRole(["PARENT", "REGULATOR", "ADMIN"]);
  if (!g.ok) return g.response;

  const c = await prisma.capsApplication.findFirst({
    where: { AND: [{ id: params.id }, subsidyScope(g.session)] },
    include: {
      children: { select: { id: true, firstName: true, lastName: true, dateOfBirth: true } },
      chosenFacility: { select: { id: true, name: true, regionId: true } },
      documents: { select: { kind: true, childId: true, fileName: true } },
    },
  });
  if (!c) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({
    id: c.id,
    caseNumber: c.caseNumber,
    status: effectiveStatus(c),
    centre: c.chosenFacility,
    children: c.children,
    documents: c.documents,
    award: c.awardTotalGyd != null
      ? { perChild: c.awardPerChildGyd, total: c.awardTotalGyd, start: c.periodStart, end: c.periodEnd }
      : null,
    declineReason: c.declineReason,
  });
}
