/**
 * Server-side wiring for the NIEER Readiness Engine.
 *
 * Reads the live Prisma graph and feeds it to the pure scoring functions
 * in `lib/nieer.ts`.  Also handles persisting NieerAssessment snapshots
 * so a regulator/state can pin the score at a specific point in time
 * (used by the Yearbook export and PDG narratives).
 */

import { prisma } from "@/lib/db";
import {
  scoreClass,
  scoreSite,
  scoreState,
  type NieerScorecard,
  type StateContext,
} from "@/lib/nieer";

const SITE_INCLUDE = {
  facility: true,
  classes: {
    include: {
      assignments: {
        include: {
          staff: {
            include: {
              credentials: true,
              pdRecords: true,
              pdPlans: true,
              coachingSessions: true,
            },
          },
        },
      },
      ratioSnapshots: true,
      screenings: true,
      observations: true,
    },
  },
  curriculumAdoptions: { include: { curriculum: true } },
  improvementPlans: true,
} as const;

const CLASS_INCLUDE = {
  assignments: {
    include: {
      staff: {
        include: {
          credentials: true,
          pdRecords: true,
          pdPlans: true,
          coachingSessions: true,
        },
      },
    },
  },
  ratioSnapshots: true,
  screenings: true,
  observations: true,
} as const;

/** Load the state-level NIEER policy context from StateConfig + curriculum catalog. */
export async function loadStateContext(tenantId: string): Promise<StateContext> {
  const standards = await prisma.learningStandard.count({ where: { tenantId } });
  const approved = await prisma.curriculum.count({ where: { approvedByState: true } });
  const cfg = await prisma.stateConfig.findMany({
    where: { tenantId, domain: "NIEER" },
  });
  const byKey = Object.fromEntries(cfg.map((c) => [c.key, c.value] as const));
  return {
    tenantId,
    hasComprehensiveELDS: standards >= 24 || byKey.ELDS_COMPREHENSIVE === "true",
    eldsTrainingProvided: byKey.ELDS_TRAINING === "true",
    approvedCurriculaCount: approved,
    curriculumTaProvided: byKey.CURRICULUM_TA === "true",
  };
}

export async function loadActiveTenant() {
  const t = await prisma.tenant.findFirst({ orderBy: { createdAt: "asc" } });
  if (!t) throw new Error("No active tenant");
  return t;
}

export async function scoreStateLive(): Promise<NieerScorecard> {
  const tenant = await loadActiveTenant();
  const ctx = await loadStateContext(tenant.id);
  const sites = await prisma.preKSite.findMany({ include: SITE_INCLUDE });
  return scoreState(sites, ctx, `${tenant.name} Pre-K`);
}

export async function scoreSiteLive(siteId: string): Promise<NieerScorecard> {
  const tenant = await loadActiveTenant();
  const ctx = await loadStateContext(tenant.id);
  const site = await prisma.preKSite.findUnique({
    where: { id: siteId },
    include: SITE_INCLUDE,
  });
  if (!site) throw new Error("Site not found");
  return scoreSite(site, ctx);
}

export async function scoreClassLive(classId: string): Promise<NieerScorecard> {
  const tenant = await loadActiveTenant();
  const ctx = await loadStateContext(tenant.id);
  const cls = await prisma.preKClass.findUnique({
    where: { id: classId },
    include: { site: { include: { improvementPlans: true } }, ...CLASS_INCLUDE },
  });
  if (!cls) throw new Error("Class not found");
  return scoreClass(cls as any, ctx, cls.site.improvementPlans);
}

export async function persistAssessment(s: NieerScorecard, computedBy?: string) {
  return prisma.nieerAssessment.create({
    data: {
      scopeType: s.scopeType,
      scopeId: s.scopeId,
      periodLabel: `${new Date().getFullYear()}`,
      totalMet: s.totalMet,
      partialCount: s.totalPartial,
      scoreJson: JSON.stringify(Object.fromEntries(s.results.map((r) => [r.code, r.verdict]))),
      evidenceJson: JSON.stringify(
        Object.fromEntries(
          s.results.map((r) => [
            r.code,
            { measure: r.measure, evidence: r.evidence, remediation: r.remediation },
          ])
        )
      ),
      computedBy: computedBy ?? "SYSTEM",
    },
  });
}
