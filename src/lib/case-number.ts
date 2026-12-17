// Case numbers shared by every CPA workflow, e.g. CPA-LC-2026-0001.
// Pure helpers only (no Prisma client import), so prisma/ scripts and unit
// tests can use them.
import type { Prisma, PrismaClient } from "@prisma/client";

/** LC licence · AD adoption · FC foster care · RF referral · CP child protection. */
export type CaseCode = "LC" | "AD" | "FC" | "RF" | "CP";

export function formatCaseNumber(code: CaseCode, year: number, n: number): string {
  return `CPA-${code}-${year}-${String(n).padStart(4, "0")}`;
}

/**
 * Next case number for a code and year, from the AdoptionSequence counter.
 * Call it inside the transaction that creates the record.
 */
export async function nextCaseNumber(
  tx: Prisma.TransactionClient | PrismaClient,
  code: CaseCode,
  year = new Date().getFullYear(),
): Promise<string> {
  const id = `${code}-${year}`;
  const row = await tx.adoptionSequence.upsert({
    where: { id },
    create: { id, lastValue: 1 },
    update: { lastValue: { increment: 1 } },
  });
  return formatCaseNumber(code, year, row.lastValue);
}

/**
 * Give every licence application without a case number one, oldest first,
 * then leave each LC-<year> counter at the highest number in use. Re-runnable.
 */
export async function backfillLicenceCaseNumbers(db: PrismaClient): Promise<number> {
  const missing = await db.application.findMany({
    where: { caseNumber: null },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { id: true, createdAt: true },
  });
  const existing = await db.application.findMany({
    where: { caseNumber: { startsWith: "CPA-LC-" } },
    select: { caseNumber: true },
  });
  const high = new Map<number, number>();
  for (const e of existing) {
    const m = /^CPA-LC-(\d{4})-(\d+)$/.exec(e.caseNumber ?? "");
    if (m) high.set(Number(m[1]), Math.max(high.get(Number(m[1])) ?? 0, Number(m[2])));
  }
  const seq = await db.adoptionSequence.findMany({ where: { id: { startsWith: "LC-" } } });
  for (const s of seq) {
    const y = Number(s.id.slice(3));
    high.set(y, Math.max(high.get(y) ?? 0, s.lastValue));
  }
  for (const a of missing) {
    const y = a.createdAt.getFullYear();
    const n = (high.get(y) ?? 0) + 1;
    high.set(y, n);
    await db.application.update({ where: { id: a.id }, data: { caseNumber: formatCaseNumber("LC", y, n) } });
  }
  for (const [y, n] of high) {
    const id = `LC-${y}`;
    await db.adoptionSequence.upsert({ where: { id }, create: { id, lastValue: n }, update: { lastValue: n } });
  }
  return missing.length;
}

export interface CaseQuery {
  /** Full case number when the input names one, e.g. "lc 2026 7" → "CPA-LC-2026-0007". */
  exact: string | null;
  /** Uppercased fragments to match anywhere in a case number. */
  partial: string[];
}

/**
 * Read what an officer typed into the case search. Tolerates lower case,
 * spaces instead of dashes, no dashes and no "CPA-" prefix. Subsidy numbers
 * (CPA-SUB-YYYY-NNNNNN) carry six digits; the rest four.
 */
export function parseCaseQuery(input: string | null | undefined): CaseQuery | null {
  const s = (input ?? "")
    .trim()
    .toUpperCase()
    .replace(/[\s_./]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  if (!s) return null;
  const m = /^(?:CPA-?)?([A-Z]{2,3})-?(\d{4})?-?(\d{1,6})?$/.exec(s);
  if (!m) return { exact: null, partial: [s] };
  const [, code, year, num] = m;
  const pad = code === "SUB" ? 6 : 4;
  const exact = year && num && num.length <= pad ? `CPA-${code}-${year}-${num.padStart(pad, "0")}` : null;
  const built = year ? ["CPA", code, year, num].filter(Boolean).join("-") : `CPA-${code}-`;
  return { exact, partial: Array.from(new Set([built, s])) };
}
