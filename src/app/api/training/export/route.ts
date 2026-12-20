import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/session";
import { staffScope } from "@/lib/scope";
import { regionLabel } from "@/lib/guyana";
import { audit, networkContext } from "@/lib/compliance/audit";
import { exportTable, toCsv } from "@/app/regulator/training/_lib/export-csv";

export const dynamic = "force-dynamic";

// CSV of the staff in the officer's regions. Minimised: no email or phone.
export async function GET(req: NextRequest) {
  const g = await requireRole(["REGULATOR", "ADMIN"]);
  if (!g.ok) return g.response;
  const session = g.session;

  const [staff, courses] = await Promise.all([
    prisma.centreStaff.findMany({
      where: staffScope(session),
      // email and phone are deliberately not selected
      select: {
        fullName: true,
        position: true,
        status: true,
        trainingState: true,
        facilityId: true,
        facility: { select: { name: true, regionId: true } },
        records: {
          select: { courseId: true, overallProgress: true, isCompleted: true, source: true, verifiedById: true, lastActivityAt: true },
        },
      },
    }),
    prisma.trainingCourse.findMany({ select: { id: true, contentType: true, recommended: true, positions: true } }),
  ]);

  const csv = "﻿" + toCsv(exportTable(staff, courses, regionLabel));
  const date = new Date().toISOString().slice(0, 10);

  await audit({
    action: "EXPORT",
    resourceType: "CentreStaff",
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "PII",
    context: { rows: staff.length, format: "csv", regions: session.role === "ADMIN" ? "ALL" : session.regionIds },
    ...networkContext(req),
    frameworks: ["NIST_AU-2"],
  });

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="workforce-training-${date}.csv"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
