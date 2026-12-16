/**
 * NIEER Yearbook Export
 *
 * Produces the CSV/JSON the Rutgers NIEER survey team requests each
 * spring, prefilled from live evidence.  Also doubles as a one-click
 * artifact regulators can attach to PDG B-5 / CCDBG quality narratives.
 */

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { scoreStateLive } from "@/lib/nieer-server";
import { BENCHMARK_BY_CODE, fundingMap, type BenchmarkCode } from "@/lib/nieer";
import { audit, networkContext } from "@/lib/compliance/audit";

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  if (session.role === "APPLICANT" || (session.role as string) === "PARENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const format = (new URL(req.url)).searchParams.get("format") ?? "json";
  const card = await scoreStateLive();
  const funding = fundingMap(card);

  // Aggregate counts for the Yearbook survey
  const tenant = await prisma.tenant.findFirst({ orderBy: { createdAt: "asc" } });
  const sites = await prisma.preKSite.count();
  const classes = await prisma.preKClass.count();
  const enrollment = await prisma.preKClass.aggregate({ _sum: { enrollment: true } });
  const staff = await prisma.staff.count();
  const credentials = await prisma.credential.groupBy({ by: ["type"], _count: true });

  const payload = {
    state: tenant?.name,
    agency: tenant?.agencyName,
    period: `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`,
    nieerScore: { met: card.totalMet, partial: card.totalPartial, of: 10 },
    benchmarks: card.results.map((r) => ({
      code: r.code,
      name: BENCHMARK_BY_CODE[r.code as BenchmarkCode].name,
      verdict: r.verdict,
      measure: r.measure,
      remediation: r.remediation,
    })),
    enrollment: {
      sites,
      classes,
      childrenEnrolled: enrollment._sum.enrollment ?? 0,
      staffCount: staff,
      credentials: Object.fromEntries(credentials.map((c) => [c.type, c._count])),
    },
    fundingOpportunities: funding.map((f) => ({
      program: f.program.code,
      name: f.program.name,
      agency: f.program.agency,
      fy26Usd: f.fy26AmountUsd,
      unlockedByMet: f.unlockedByMet,
      blockedBy: f.blockedBy,
    })),
    generatedAt: new Date().toISOString(),
    generatedBy: session.email,
    signature: "AEGIS-NIEER-EXPORT-v1",
  };

  await audit({
    action: "EXPORT",
    resourceType: "NieerYearbook",
    resourceId: tenant?.id,
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    classification: "CONFIDENTIAL",
    context: { format, score: card.totalMet, partial: card.totalPartial },
    ...networkContext(req),
    frameworks: ["NIST_AU-2", "SOC2_CC7.2", "FEDRAMP_AU-2"],
  });

  if (format === "csv") {
    const lines: string[] = [];
    lines.push("benchmark_code,benchmark_name,verdict,measure,remediation");
    for (const b of payload.benchmarks) {
      const cell = (s: string | undefined) => `"${(s ?? "").replace(/"/g, '""')}"`;
      lines.push([b.code, cell(b.name), b.verdict, cell(b.measure), cell(b.remediation)].join(","));
    }
    return new NextResponse(lines.join("\n"), {
      status: 200,
      headers: {
        "content-type": "text/csv",
        "content-disposition": `attachment; filename="nieer-yearbook-${tenant?.code ?? "state"}-${new Date().getFullYear()}.csv"`,
      },
    });
  }

  return NextResponse.json(payload, {
    headers: {
      "content-disposition": `attachment; filename="nieer-yearbook-${tenant?.code ?? "state"}-${new Date().getFullYear()}.json"`,
    },
  });
}
