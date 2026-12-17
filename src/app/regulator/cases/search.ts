// Server-only: find a case by number across every workflow, inside the same
// role and region scope that each case's own staff page applies.
import { prisma } from "@/lib/db";
import type { SessionPayload } from "@/lib/session";
import { adverseActionScope, applicationScope } from "@/lib/scope";
import { subsidyScope } from "@/lib/subsidy-server";
import { staffRegionWhere } from "@/lib/adoption";
import { maskName } from "@/lib/adoption-statuses";
import type { CaseQuery } from "@/lib/case-number";

export type Workflow = "LICENCE" | "SUBSIDY" | "ADOPTION" | "FOSTER" | "REFERRAL" | "PROTECTION" | "COMPLIANCE";

export interface CaseHit {
  workflow: Workflow;
  caseNumber: string;
  name: string;
  status: string;
  href: string;
}

const LIMIT = 10;

type Match = { equals: string } | { contains: string; mode: "insensitive" };

async function lookup(session: SessionPayload, m: Match, take: number): Promise<CaseHit[]> {
  const region = staffRegionWhere(session);
  const [licence, subsidy, adoption, referral, protection, compliance] = await Promise.all([
    prisma.application.findMany({
      // Drafts are hidden from staff, as in the work queue.
      where: { AND: [applicationScope(session), { status: { not: "DRAFT" } }, { caseNumber: m }] },
      select: { id: true, caseNumber: true, centerName: true, status: true },
      orderBy: { caseNumber: "asc" },
      take,
    }),
    prisma.capsApplication.findMany({
      where: { AND: [subsidyScope(session), { caseNumber: m }] },
      select: { id: true, caseNumber: true, status: true, periodEnd: true, applicant: { select: { name: true } } },
      orderBy: { caseNumber: "asc" },
      take,
    }),
    prisma.adoptionApplication.findMany({
      where: { AND: [region, { reference: m }] },
      select: {
        id: true,
        reference: true,
        type: true,
        status: true,
        applicants: { orderBy: { position: "asc" }, take: 1, select: { firstName: true, surname: true } },
      },
      orderBy: { reference: "asc" },
      take,
    }),
    prisma.childReferral.findMany({
      where: { AND: [region, { reference: m }] },
      select: { id: true, reference: true, status: true, childFirstName: true, childSurname: true },
      orderBy: { reference: "asc" },
      take,
    }),
    prisma.protectionCase.findMany({
      where: { AND: [region, { reference: m }] },
      select: { id: true, reference: true, status: true, childFirstName: true, childSurname: true },
      orderBy: { reference: "asc" },
      take,
    }),
    prisma.adverseAction.findMany({
      where: { AND: [adverseActionScope(session), { caseNumber: m }] },
      select: { id: true, caseNumber: true, status: true, facility: { select: { name: true } } },
      orderBy: { caseNumber: "asc" },
      take,
    }),
  ]);

  return [
    ...licence.map((a) => ({
      workflow: "LICENCE" as const,
      caseNumber: a.caseNumber ?? "",
      name: a.centerName,
      status: a.status,
      href: `/regulator/applications/${a.id}`,
    })),
    ...subsidy.map((c) => ({
      workflow: "SUBSIDY" as const,
      caseNumber: c.caseNumber,
      name: c.applicant.name,
      status: c.periodEnd && c.status === "APPROVED" && c.periodEnd < new Date() ? "ENDED" : c.status,
      href: `/regulator/subsidy/${c.id}`,
    })),
    ...adoption.map((c) => ({
      workflow: (c.type === "FOSTER" ? "FOSTER" : "ADOPTION") as Workflow,
      caseNumber: c.reference,
      name: c.applicants[0] ? `${c.applicants[0].firstName} ${c.applicants[0].surname}` : "—",
      status: c.status,
      href: `/regulator/adoption/${c.id}`,
    })),
    ...referral.map((r) => ({
      workflow: "REFERRAL" as const,
      caseNumber: r.reference,
      name: maskName(r.childFirstName, r.childSurname),
      status: r.status,
      href: `/regulator/referrals/${r.id}`,
    })),
    ...protection.map((c) => ({
      workflow: "PROTECTION" as const,
      caseNumber: c.reference,
      name: maskName(c.childFirstName, c.childSurname),
      status: c.status,
      href: `/regulator/protection/${c.id}`,
    })),
    ...compliance.map((c) => ({
      workflow: "COMPLIANCE" as const,
      caseNumber: c.caseNumber,
      name: c.facility.name,
      status: c.status,
      href: `/regulator/enforcement/${c.id}`,
    })),
  ];
}

/** One case when the number matches exactly, otherwise up to 25 partial matches. */
export async function searchCases(
  session: SessionPayload,
  q: CaseQuery,
): Promise<{ exact: CaseHit | null; matches: CaseHit[] }> {
  if (q.exact) {
    const [hit] = await lookup(session, { equals: q.exact }, 1);
    if (hit) return { exact: hit, matches: [] };
  }
  const seen = new Map<string, CaseHit>();
  for (const term of q.partial) {
    for (const h of await lookup(session, { contains: term, mode: "insensitive" }, LIMIT)) seen.set(h.href, h);
  }
  const matches = Array.from(seen.values())
    .sort((a, b) => a.caseNumber.localeCompare(b.caseNumber))
    .slice(0, 25);
  return { exact: null, matches };
}
