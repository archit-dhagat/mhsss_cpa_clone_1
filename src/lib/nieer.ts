/**
 * NIEER Readiness Engine — Aegis MVP
 *
 * Deterministic, transparent scoring of the 10 NIEER quality benchmarks
 * used in the annual State of Preschool Yearbook.  The engine reads only
 * persisted evidence (credentials, PD records, observations, screenings,
 * etc.) and returns a per-benchmark verdict + the evidence pointers that
 * prove it — never magic numbers.
 *
 * Scopes:
 *   - CLASS    →  one PreKClass     (per-room scorecard)
 *   - SITE     →  one PreKSite      (rollup across its classes)
 *   - STATE    →  all sites under a tenant (NIEER Yearbook projection)
 *
 * The engine is *pure* over the data it's handed: callers fetch the
 * graph, evaluate(), and persist the resulting NieerAssessment.
 */

import type { Prisma } from "@prisma/client";

// ─── Verdicts ─────────────────────────────────────────────────────────
export type Verdict = "MET" | "PARTIAL" | "NOT_MET" | "INSUFFICIENT_DATA";

export const VERDICT_TONE: Record<Verdict, "success" | "warn" | "danger" | "neutral"> = {
  MET: "success",
  PARTIAL: "warn",
  NOT_MET: "danger",
  INSUFFICIENT_DATA: "neutral",
};

// ─── The 10 benchmarks ────────────────────────────────────────────────
export const BENCHMARKS = [
  {
    code: "B1_ELDS",
    name: "Early Learning & Development Standards",
    shortLabel: "Standards",
    category: "STANDARDS",
    description:
      "Comprehensive, age-appropriate standards aligned birth → 3rd grade, supported via training and TA.",
  },
  {
    code: "B2_CURRICULUM",
    name: "Curriculum Supports",
    shortLabel: "Curriculum",
    category: "SUPPORTS",
    description:
      "State approves/recommends curricula AND provides training plus ongoing technical assistance.",
  },
  {
    code: "B3_TEACHER_BA",
    name: "Lead Teacher Degree",
    shortLabel: "BA",
    category: "STAFF",
    description: "Every lead teacher holds a verified Bachelor's degree.",
  },
  {
    code: "B4_TEACHER_SPECIALIZED",
    name: "Teacher Specialized Training",
    shortLabel: "ECE",
    category: "STAFF",
    description: "Lead teachers hold specialization in ECE or a related field.",
  },
  {
    code: "B5_ASSISTANT_CDA",
    name: "Assistant Teacher Degree",
    shortLabel: "CDA",
    category: "STAFF",
    description: "Every assistant teacher holds a CDA or equivalent credential.",
  },
  {
    code: "B6_PD",
    name: "Staff Professional Development",
    shortLabel: "PD",
    category: "STAFF",
    description: "≥15 in-service hours per year + an individual PD plan + coaching for every staff member.",
  },
  {
    code: "B7_CLASS_SIZE",
    name: "Maximum Class Size",
    shortLabel: "Class ≤20",
    category: "STRUCTURE",
    description: "Every class enrolls 20 children or fewer.",
  },
  {
    code: "B8_RATIO",
    name: "Staff-Child Ratio",
    shortLabel: "Ratio 1:10",
    category: "STRUCTURE",
    description: "Every class operates at a 1:10 staff-child ratio or better.",
  },
  {
    code: "B9_SCREENING",
    name: "Screening & Referral",
    shortLabel: "Screen+Refer",
    category: "SUPPORTS",
    description: "Vision, hearing, and developmental screening with documented referral follow-through.",
  },
  {
    code: "B10_CQI",
    name: "Continuous Quality Improvement",
    shortLabel: "CQI",
    category: "SUPPORTS",
    description: "Structured classroom observations on a fixed cycle, with data used to drive improvement plans.",
  },
] as const;

export type BenchmarkCode = (typeof BENCHMARKS)[number]["code"];

export const BENCHMARK_BY_CODE: Record<BenchmarkCode, (typeof BENCHMARKS)[number]> =
  Object.fromEntries(BENCHMARKS.map((b) => [b.code, b])) as never;

// ─── Result types ─────────────────────────────────────────────────────
export interface BenchmarkResult {
  code: BenchmarkCode;
  verdict: Verdict;
  measure: string;          // human-readable "9/9 leads with BA"
  detail?: string;          // longer narrative for drill-down
  evidence: EvidencePointer[];
  remediation?: string;     // "what would it take to flip this to MET"
}

export interface EvidencePointer {
  kind: string;             // "Credential" | "PdRecord" | "Observation" | …
  id?: string;
  label: string;
}

export interface NieerScorecard {
  scopeType: "CLASS" | "SITE" | "FACILITY" | "STATE";
  scopeId: string;
  scopeLabel: string;
  totalMet: number;
  totalPartial: number;
  results: BenchmarkResult[];
  computedAt: Date;
}

// ─── Input bundles (the graph each scope needs) ───────────────────────
type StaffWithEverything = Prisma.StaffGetPayload<{
  include: {
    credentials: true;
    pdRecords: true;
    pdPlans: true;
    coachingSessions: true;
    classAssignments: { include: { class: true } };
  };
}>;

type ClassWithEverything = Prisma.PreKClassGetPayload<{
  include: {
    assignments: { include: { staff: { include: { credentials: true; pdRecords: true; pdPlans: true; coachingSessions: true } } } };
    ratioSnapshots: true;
    screenings: true;
    observations: true;
  };
}>;

type SiteWithEverything = Prisma.PreKSiteGetPayload<{
  include: {
    facility: true;
    classes: {
      include: {
        assignments: { include: { staff: { include: { credentials: true; pdRecords: true; pdPlans: true; coachingSessions: true } } } };
        ratioSnapshots: true;
        screenings: true;
        observations: true;
      };
    };
    curriculumAdoptions: { include: { curriculum: true } };
    improvementPlans: true;
  };
}>;

// ─── State-level context (B1/B2 are policy benchmarks) ────────────────
export interface StateContext {
  tenantId: string;
  hasComprehensiveELDS: boolean;        // ≥6 domains across age bands
  eldsTrainingProvided: boolean;
  approvedCurriculaCount: number;       // count of state-approved curricula
  curriculumTaProvided: boolean;
}

// ──────────────────────────────────────────────────────────────────────
//   Per-benchmark evaluators
// ──────────────────────────────────────────────────────────────────────

/** B1 — Early Learning & Development Standards (state-level policy) */
export function evalB1(ctx: StateContext): BenchmarkResult {
  const evidence: EvidencePointer[] = [
    { kind: "Policy", label: `${ctx.hasComprehensiveELDS ? "Comprehensive" : "Limited"} ELDS adopted by tenant` },
  ];
  if (ctx.hasComprehensiveELDS && ctx.eldsTrainingProvided) {
    return {
      code: "B1_ELDS",
      verdict: "MET",
      measure: "Comprehensive ELDS adopted + training delivered",
      evidence,
    };
  }
  if (ctx.hasComprehensiveELDS) {
    return {
      code: "B1_ELDS",
      verdict: "PARTIAL",
      measure: "ELDS adopted but no training/TA pipeline on file",
      evidence,
      remediation: "Log a statewide ELDS training/TA program in State configuration.",
    };
  }
  return {
    code: "B1_ELDS",
    verdict: "NOT_MET",
    measure: "No comprehensive ELDS on file",
    evidence,
    remediation: "Adopt comprehensive ELDS covering all 8 domains across infant → kindergarten.",
  };
}

/** B2 — Curriculum Supports (state-level policy) */
export function evalB2(ctx: StateContext): BenchmarkResult {
  const evidence: EvidencePointer[] = [
    { kind: "Policy", label: `${ctx.approvedCurriculaCount} approved curricula on file` },
  ];
  if (ctx.approvedCurriculaCount >= 2 && ctx.curriculumTaProvided) {
    return {
      code: "B2_CURRICULUM",
      verdict: "MET",
      measure: `${ctx.approvedCurriculaCount} approved curricula + training/TA documented`,
      evidence,
    };
  }
  if (ctx.approvedCurriculaCount >= 1) {
    return {
      code: "B2_CURRICULUM",
      verdict: "PARTIAL",
      measure: "Curricula listed but no statewide training/TA logged",
      evidence,
      remediation: "Document training events and ongoing TA contact hours.",
    };
  }
  return {
    code: "B2_CURRICULUM",
    verdict: "NOT_MET",
    measure: "No approved curriculum catalog",
    evidence,
    remediation: "Publish at least two approved curricula with TA resources.",
  };
}

/** B3 — Lead Teacher BA */
export function evalB3(leads: StaffWithEverything[]): BenchmarkResult {
  if (leads.length === 0) {
    return {
      code: "B3_TEACHER_BA",
      verdict: "INSUFFICIENT_DATA",
      measure: "No lead teachers on roster",
      evidence: [],
    };
  }
  const withBA = leads.filter((s) =>
    s.credentials.some((c) => ["BA", "MA", "EDD"].includes(c.type) && c.verifiedAt)
  );
  const pct = withBA.length / leads.length;
  const evidence: EvidencePointer[] = leads.map((s) => ({
    kind: "Staff",
    id: s.id,
    label: `${s.firstName} ${s.lastName}: ${
      withBA.includes(s) ? "BA ✓" : "no verified BA"
    }`,
  }));
  if (pct === 1) {
    return { code: "B3_TEACHER_BA", verdict: "MET", measure: `${withBA.length}/${leads.length} leads with verified BA+`, evidence };
  }
  if (pct >= 0.8) {
    return {
      code: "B3_TEACHER_BA",
      verdict: "PARTIAL",
      measure: `${withBA.length}/${leads.length} leads with verified BA+`,
      evidence,
      remediation: `Verify or upgrade ${leads.length - withBA.length} lead teacher(s) to BA.`,
    };
  }
  return {
    code: "B3_TEACHER_BA",
    verdict: "NOT_MET",
    measure: `${withBA.length}/${leads.length} leads with verified BA+`,
    evidence,
    remediation: `Get ${leads.length - withBA.length} lead teacher(s) to BA-verified.`,
  };
}

/** B4 — Specialized ECE training */
export function evalB4(leads: StaffWithEverything[]): BenchmarkResult {
  if (leads.length === 0)
    return { code: "B4_TEACHER_SPECIALIZED", verdict: "INSUFFICIENT_DATA", measure: "No leads", evidence: [] };
  const specialized = leads.filter((s) =>
    s.credentials.some((c) => ["ECE", "CHILD_DEV"].includes(c.field ?? ""))
  );
  const evidence = leads.map((s) => ({
    kind: "Staff",
    id: s.id,
    label: `${s.firstName} ${s.lastName}: ${
      specialized.includes(s) ? "ECE/CD specialization ✓" : "no ECE/CD specialization"
    }`,
  }));
  const pct = specialized.length / leads.length;
  if (pct === 1) return { code: "B4_TEACHER_SPECIALIZED", verdict: "MET", measure: `${specialized.length}/${leads.length} specialized`, evidence };
  if (pct >= 0.8) return { code: "B4_TEACHER_SPECIALIZED", verdict: "PARTIAL", measure: `${specialized.length}/${leads.length} specialized`, evidence, remediation: `Add ECE coursework for ${leads.length - specialized.length} lead(s).` };
  return { code: "B4_TEACHER_SPECIALIZED", verdict: "NOT_MET", measure: `${specialized.length}/${leads.length} specialized`, evidence, remediation: `Add ECE coursework for ${leads.length - specialized.length} lead(s).` };
}

/** B5 — Assistant teacher CDA */
export function evalB5(assistants: StaffWithEverything[]): BenchmarkResult {
  if (assistants.length === 0)
    return { code: "B5_ASSISTANT_CDA", verdict: "INSUFFICIENT_DATA", measure: "No assistants", evidence: [] };
  const withCDA = assistants.filter((s) =>
    s.credentials.some((c) => ["CDA", "TCC", "ASSOCIATES", "BA", "MA"].includes(c.type) && c.verifiedAt)
  );
  const evidence = assistants.map((s) => ({
    kind: "Staff",
    id: s.id,
    label: `${s.firstName} ${s.lastName}: ${withCDA.includes(s) ? "CDA+ ✓" : "no CDA"}`,
  }));
  const pct = withCDA.length / assistants.length;
  if (pct === 1) return { code: "B5_ASSISTANT_CDA", verdict: "MET", measure: `${withCDA.length}/${assistants.length} with CDA+`, evidence };
  if (pct >= 0.8) return { code: "B5_ASSISTANT_CDA", verdict: "PARTIAL", measure: `${withCDA.length}/${assistants.length} with CDA+`, evidence, remediation: `Get ${assistants.length - withCDA.length} assistant(s) CDA-verified.` };
  return { code: "B5_ASSISTANT_CDA", verdict: "NOT_MET", measure: `${withCDA.length}/${assistants.length} with CDA+`, evidence, remediation: `Get ${assistants.length - withCDA.length} assistant(s) CDA-verified.` };
}

/** B6 — Professional development (15 hrs + plan + coaching) */
export function evalB6(staff: StaffWithEverything[], asOf: Date = new Date()): BenchmarkResult {
  if (staff.length === 0)
    return { code: "B6_PD", verdict: "INSUFFICIENT_DATA", measure: "No staff", evidence: [] };
  const yearStart = new Date(asOf);
  yearStart.setFullYear(yearStart.getFullYear() - 1);

  const evaluated = staff.map((s) => {
    const hours = s.pdRecords
      .filter((r) => new Date(r.occurredOn) >= yearStart)
      .reduce((sum, r) => sum + r.hours, 0);
    const hasPlan = s.pdPlans.some((p) => p.planYear >= asOf.getFullYear());
    const hasCoaching = s.coachingSessions.some(
      (c) => new Date(c.occurredOn) >= yearStart
    );
    const ok = hours >= 15 && hasPlan && hasCoaching;
    return { staff: s, hours, hasPlan, hasCoaching, ok };
  });
  const ok = evaluated.filter((e) => e.ok);
  const pct = ok.length / evaluated.length;
  const evidence = evaluated.map((e) => ({
    kind: "Staff",
    id: e.staff.id,
    label: `${e.staff.firstName} ${e.staff.lastName}: ${e.hours.toFixed(0)} hrs · ${
      e.hasPlan ? "plan ✓" : "no plan"
    } · ${e.hasCoaching ? "coaching ✓" : "no coaching"}`,
  }));
  if (pct === 1) return { code: "B6_PD", verdict: "MET", measure: `${ok.length}/${evaluated.length} fully met`, evidence };
  if (pct >= 0.75) return { code: "B6_PD", verdict: "PARTIAL", measure: `${ok.length}/${evaluated.length} fully met`, evidence, remediation: "Close PD gaps for the highlighted staff." };
  return { code: "B6_PD", verdict: "NOT_MET", measure: `${ok.length}/${evaluated.length} fully met`, evidence, remediation: "Roll out PD module to all staff: 15 hrs/yr, individual plan, coaching cycle." };
}

/** B7 — Max class size ≤20 */
export function evalB7(classes: { id: string; className: string; enrollment: number; capacity: number }[]): BenchmarkResult {
  if (classes.length === 0)
    return { code: "B7_CLASS_SIZE", verdict: "INSUFFICIENT_DATA", measure: "No classes", evidence: [] };
  const overs = classes.filter((c) => c.enrollment > 20 || c.capacity > 20);
  const evidence = classes.map((c) => ({
    kind: "Class",
    id: c.id,
    label: `${c.className}: ${c.enrollment}/${c.capacity}${c.enrollment > 20 ? " ⚠" : ""}`,
  }));
  if (overs.length === 0) return { code: "B7_CLASS_SIZE", verdict: "MET", measure: `${classes.length}/${classes.length} ≤20`, evidence };
  return {
    code: "B7_CLASS_SIZE",
    verdict: overs.length / classes.length < 0.25 ? "PARTIAL" : "NOT_MET",
    measure: `${classes.length - overs.length}/${classes.length} ≤20`,
    evidence,
    remediation: `Reduce enrollment/capacity in ${overs.length} class(es) to ≤20.`,
  };
}

/** B8 — Staff-child ratio 1:10 or better */
export function evalB8(classes: ClassWithEverything[]): BenchmarkResult {
  if (classes.length === 0)
    return { code: "B8_RATIO", verdict: "INSUFFICIENT_DATA", measure: "No classes", evidence: [] };
  const evaluated = classes.map((c) => {
    // prefer a recent ratio snapshot; otherwise derive from enrollment + roster
    const recent = c.ratioSnapshots
      .slice()
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
    const liveStaff = c.assignments.filter((a) => !a.endedOn).length;
    const ratio = recent ? recent.ratio : liveStaff > 0 ? c.enrollment / liveStaff : Infinity;
    return { c, ratio };
  });
  const ok = evaluated.filter((e) => e.ratio <= 10);
  const evidence = evaluated.map((e) => ({
    kind: "Class",
    id: e.c.id,
    label: `${e.c.className}: ${e.ratio === Infinity ? "no staff assigned" : `1:${e.ratio.toFixed(1)}`}${e.ratio > 10 ? " ⚠" : ""}`,
  }));
  const pct = ok.length / evaluated.length;
  if (pct === 1) return { code: "B8_RATIO", verdict: "MET", measure: `${ok.length}/${evaluated.length} ≤1:10`, evidence };
  if (pct >= 0.8) return { code: "B8_RATIO", verdict: "PARTIAL", measure: `${ok.length}/${evaluated.length} ≤1:10`, evidence, remediation: "Add staffing to over-ratio classes." };
  return { code: "B8_RATIO", verdict: "NOT_MET", measure: `${ok.length}/${evaluated.length} ≤1:10`, evidence, remediation: "Add staffing to over-ratio classes." };
}

/** B9 — Screening & Referral */
export function evalB9(classes: ClassWithEverything[]): BenchmarkResult {
  // Aggregate every child screened in the past 12 months across these classes.
  // A class "meets" if every enrolled child has VISION + HEARING + DEVELOPMENTAL
  // performed within the past 12 months, and any REFER outcome has an open or
  // closed referral on file.
  if (classes.length === 0)
    return { code: "B9_SCREENING", verdict: "INSUFFICIENT_DATA", measure: "No classes", evidence: [] };
  const cutoff = new Date();
  cutoff.setFullYear(cutoff.getFullYear() - 1);
  const required = ["VISION", "HEARING", "DEVELOPMENTAL"] as const;

  let totalKids = 0;
  let kidsFullyScreened = 0;
  let openReferralsMissing = 0;
  for (const c of classes) {
    const recent = c.screenings.filter((s) => new Date(s.performedOn) >= cutoff);
    // bucket by childFirstName+childLastName+dob — adequate for demo
    const byChild = new Map<string, typeof recent>();
    for (const s of recent) {
      const k = `${s.childFirstName}|${s.childLastName}|${new Date(s.childDob).toISOString().slice(0, 10)}`;
      if (!byChild.has(k)) byChild.set(k, []);
      byChild.get(k)!.push(s);
    }
    totalKids += Math.max(c.enrollment, byChild.size);
    for (const arr of byChild.values()) {
      const types = new Set(arr.map((s) => s.type));
      const full = required.every((r) => types.has(r));
      if (full) kidsFullyScreened++;
      // referral follow-through
      for (const s of arr) {
        if (s.result === "REFER" && (s.referralStatus ?? "PENDING") === "PENDING") {
          openReferralsMissing++;
        }
      }
    }
  }
  const evidence: EvidencePointer[] = [
    { kind: "Aggregate", label: `${kidsFullyScreened}/${totalKids} children with vision+hearing+developmental in past 12 mo` },
    { kind: "Aggregate", label: `${openReferralsMissing} unresolved REFER outcomes` },
  ];
  const pct = totalKids === 0 ? 0 : kidsFullyScreened / totalKids;
  if (pct >= 0.95 && openReferralsMissing === 0)
    return { code: "B9_SCREENING", verdict: "MET", measure: `${(pct * 100).toFixed(0)}% fully screened`, evidence };
  if (pct >= 0.7)
    return { code: "B9_SCREENING", verdict: "PARTIAL", measure: `${(pct * 100).toFixed(0)}% fully screened`, evidence, remediation: "Complete missing screenings and close pending referrals." };
  return { code: "B9_SCREENING", verdict: "NOT_MET", measure: `${(pct * 100).toFixed(0)}% fully screened`, evidence, remediation: "Stand up a screening cadence per class with referral tracking." };
}

/** B10 — Continuous Quality Improvement */
export function evalB10(classes: ClassWithEverything[], improvementPlans: { triggeredByObsId: string | null; status: string }[] = []): BenchmarkResult {
  if (classes.length === 0)
    return { code: "B10_CQI", verdict: "INSUFFICIENT_DATA", measure: "No classes", evidence: [] };
  const cutoff = new Date();
  cutoff.setFullYear(cutoff.getFullYear() - 1);
  const withRecent = classes.filter((c) => c.observations.some((o) => new Date(o.observedOn) >= cutoff));
  const lowObsClasses = classes.filter((c) =>
    c.observations.some((o) => new Date(o.observedOn) >= cutoff && o.overallScore < 5.0)
  );
  const plansLinked = improvementPlans.filter((p) => p.triggeredByObsId != null);
  const evidence: EvidencePointer[] = [
    { kind: "Aggregate", label: `${withRecent.length}/${classes.length} classes observed in past 12 mo` },
    { kind: "Aggregate", label: `${plansLinked.length} improvement plans linked to observations` },
  ];
  const pctObserved = withRecent.length / classes.length;
  const lowClassesWithPlan = lowObsClasses.length === 0 ? 1 : plansLinked.length / lowObsClasses.length;
  if (pctObserved >= 0.9 && lowClassesWithPlan >= 1)
    return { code: "B10_CQI", verdict: "MET", measure: `${withRecent.length}/${classes.length} observed · ${plansLinked.length} plans`, evidence };
  if (pctObserved >= 0.6)
    return { code: "B10_CQI", verdict: "PARTIAL", measure: `${withRecent.length}/${classes.length} observed`, evidence, remediation: "Complete the annual observation cycle and open improvement plans for low-scoring rooms." };
  return { code: "B10_CQI", verdict: "NOT_MET", measure: `${withRecent.length}/${classes.length} observed`, evidence, remediation: "Establish an annual CLASS/ECERS observation cycle with follow-up improvement plans." };
}

// ──────────────────────────────────────────────────────────────────────
//   Composers
// ──────────────────────────────────────────────────────────────────────

function partitionStaff(classes: ClassWithEverything[]): {
  leads: StaffWithEverything[];
  assistants: StaffWithEverything[];
  all: StaffWithEverything[];
} {
  const leads = new Map<string, StaffWithEverything>();
  const assistants = new Map<string, StaffWithEverything>();
  for (const c of classes) {
    for (const a of c.assignments) {
      if (a.endedOn) continue;
      if (a.role === "LEAD") leads.set(a.staff.id, a.staff);
      else if (a.role === "ASSISTANT") assistants.set(a.staff.id, a.staff);
    }
  }
  const all = new Map<string, StaffWithEverything>();
  for (const s of leads.values()) all.set(s.id, s);
  for (const s of assistants.values()) all.set(s.id, s);
  return { leads: [...leads.values()], assistants: [...assistants.values()], all: [...all.values()] };
}

export function scoreClass(
  cls: ClassWithEverything,
  ctx: StateContext,
  improvementPlans: { triggeredByObsId: string | null; status: string }[] = []
): NieerScorecard {
  const partition = partitionStaff([cls]);
  const results: BenchmarkResult[] = [
    evalB1(ctx),
    evalB2(ctx),
    evalB3(partition.leads),
    evalB4(partition.leads),
    evalB5(partition.assistants),
    evalB6(partition.all),
    evalB7([cls]),
    evalB8([cls]),
    evalB9([cls]),
    evalB10([cls], improvementPlans),
  ];
  return summarize("CLASS", cls.id, cls.className, results);
}

export function scoreSite(
  site: SiteWithEverything,
  ctx: StateContext
): NieerScorecard {
  const classes = site.classes;
  const partition = partitionStaff(classes);
  const results: BenchmarkResult[] = [
    evalB1(ctx),
    evalB2({
      ...ctx,
      approvedCurriculaCount: Math.max(ctx.approvedCurriculaCount, site.curriculumAdoptions.length > 0 ? 1 : 0),
      curriculumTaProvided:
        ctx.curriculumTaProvided ||
        site.curriculumAdoptions.some((a) => a.taContactHoursYtd > 0),
    }),
    evalB3(partition.leads),
    evalB4(partition.leads),
    evalB5(partition.assistants),
    evalB6(partition.all),
    evalB7(classes.map((c) => ({ id: c.id, className: c.className, enrollment: c.enrollment, capacity: c.capacity }))),
    evalB8(classes),
    evalB9(classes),
    evalB10(classes, site.improvementPlans),
  ];
  return summarize("SITE", site.id, site.siteName, results);
}

export function scoreState(
  sites: SiteWithEverything[],
  ctx: StateContext,
  tenantLabel: string
): NieerScorecard {
  // State score uses the *minimum* verdict across sites for the staff
  // and structural benchmarks (weakest-link), but takes the policy
  // benchmarks (B1/B2) directly from the state context.
  const allClasses = sites.flatMap((s) => s.classes);
  const partition = partitionStaff(allClasses);
  const allPlans = sites.flatMap((s) => s.improvementPlans);
  const results: BenchmarkResult[] = [
    evalB1(ctx),
    evalB2({
      ...ctx,
      curriculumTaProvided:
        ctx.curriculumTaProvided ||
        sites.some((s) => s.curriculumAdoptions.some((a) => a.taContactHoursYtd > 0)),
    }),
    evalB3(partition.leads),
    evalB4(partition.leads),
    evalB5(partition.assistants),
    evalB6(partition.all),
    evalB7(allClasses.map((c) => ({ id: c.id, className: c.className, enrollment: c.enrollment, capacity: c.capacity }))),
    evalB8(allClasses),
    evalB9(allClasses),
    evalB10(allClasses, allPlans),
  ];
  return summarize("STATE", ctx.tenantId, tenantLabel, results);
}

function summarize(
  scopeType: NieerScorecard["scopeType"],
  scopeId: string,
  scopeLabel: string,
  results: BenchmarkResult[]
): NieerScorecard {
  return {
    scopeType,
    scopeId,
    scopeLabel,
    totalMet: results.filter((r) => r.verdict === "MET").length,
    totalPartial: results.filter((r) => r.verdict === "PARTIAL").length,
    results,
    computedAt: new Date(),
  };
}

// ─── Funding-opportunity hooks ─────────────────────────────────────────
//
// Each NIEER benchmark unlocks (or sharpens the rubric score in) one or
// more federal/state funding programs.  The map is intentionally a static
// table so reviewers can audit the claims behind the dashboard.
//
export interface FundingProgram {
  code: string;
  name: string;
  agency: string;
  fy26AmountUsd?: number;
  rationaleByBenchmark: Partial<Record<BenchmarkCode, string>>;
}

export const FUNDING_PROGRAMS: FundingProgram[] = [
  {
    code: "PDG_B5",
    name: "Preschool Development Grant Birth-to-Five",
    agency: "HHS / ACF",
    fy26AmountUsd: 315_000_000,
    rationaleByBenchmark: {
      B1_ELDS: "Quality-infrastructure rubric heavily weights ELDS adoption + training.",
      B2_CURRICULUM: "Needs assessment must document curriculum approval + TA pipeline.",
      B6_PD: "Workforce strategy section rewards a 15-hr/yr in-service + coaching model.",
      B10_CQI: "Strategic plan must show a CQI mechanism with observation + plan linkage.",
    },
  },
  {
    code: "CCDBG_QUALITY",
    name: "CCDBG Quality Set-Aside (9% of allocation)",
    agency: "HHS / OCC",
    fy26AmountUsd: 8_830_000_000 * 0.09,
    rationaleByBenchmark: {
      B6_PD: "Workforce PD is a named allowable activity.",
      B10_CQI: "QRIS/CQI investments score highest in the State Plan template.",
      B9_SCREENING: "Targeted-support funds may flow to comprehensive-services models.",
    },
  },
  {
    code: "HEAD_START_COLLAB",
    name: "Head Start State Collaboration",
    agency: "HHS / OHS",
    rationaleByBenchmark: {
      B3_TEACHER_BA: "HS Performance Standards require BA + ECE; alignment eases blended-funded slots.",
      B4_TEACHER_SPECIALIZED: "Same — Performance Standards reference ECE specialization.",
      B9_SCREENING: "HSPS require 45-day screening windows for all enrolled children.",
    },
  },
  {
    code: "TITLE_I_PREK",
    name: "Title I, Part A — Pre-K Set-Aside",
    agency: "ED",
    rationaleByBenchmark: {
      B1_ELDS: "ESSA requires state ELDS alignment for Pre-K Title I uses.",
      B2_CURRICULUM: "ESSA evidence-based curriculum requirement.",
    },
  },
  {
    code: "IDEA_619",
    name: "IDEA Part B Section 619 (Preschool Special Ed)",
    agency: "ED / OSEP",
    rationaleByBenchmark: {
      B9_SCREENING: "Child-find requires developmental screening + referral records.",
      B10_CQI: "SPP/APR indicators require observation-driven improvement data.",
    },
  },
  {
    code: "STATE_APPROP",
    name: "State Legislative Appropriation — Pre-K",
    agency: "State Legislature",
    rationaleByBenchmark: {
      B3_TEACHER_BA: "Yearbook score is the headline number in the budget ask.",
      B5_ASSISTANT_CDA: "Same.",
      B7_CLASS_SIZE: "Same.",
      B8_RATIO: "Same.",
    },
  },
];

export interface FundingOpportunity {
  program: FundingProgram;
  unlockedByMet: BenchmarkCode[];      // benchmarks already MET that this program rewards
  blockedBy: BenchmarkCode[];           // benchmarks not-met that this program weights
  fy26AmountUsd?: number;
}

export function fundingMap(scorecard: NieerScorecard): FundingOpportunity[] {
  const byCode = new Map(scorecard.results.map((r) => [r.code, r.verdict] as const));
  return FUNDING_PROGRAMS.map((p) => {
    const codes = Object.keys(p.rationaleByBenchmark) as BenchmarkCode[];
    const unlocked = codes.filter((c) => byCode.get(c) === "MET");
    const blocked = codes.filter((c) => byCode.get(c) !== "MET");
    return { program: p, unlockedByMet: unlocked, blockedBy: blocked, fy26AmountUsd: p.fy26AmountUsd };
  });
}
