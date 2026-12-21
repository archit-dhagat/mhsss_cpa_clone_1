// Minimum Standards area state on an assessment. Pure: safe in client components and unit tests.
//
// An area is marked satisfactory by the inspector. Findings do not block the mark: an area can be
// satisfactory with notes (marked and has findings). Recording PASSED needs every area marked.

import { STANDARD_AREAS } from "@/lib/standards";

export type AreaState = "NOT_CHECKED" | "SATISFACTORY" | "SATISFACTORY_WITH_NOTES" | "FINDING";

export interface AreaMarkLite {
  areaCode: string;
  note?: string | null;
}

export interface AreaFindingLite {
  indicatorCode: string;
}

export interface AreaSummary {
  total: number;
  satisfactory: number;
  withNotes: number;
  unmarked: number;
}

export function areaState(areaCode: string, marks: AreaMarkLite[], findings: AreaFindingLite[]): AreaState {
  const marked = marks.some((m) => m.areaCode === areaCode);
  const hasFindings = findings.some((f) => f.indicatorCode === areaCode);
  if (marked) return hasFindings ? "SATISFACTORY_WITH_NOTES" : "SATISFACTORY";
  return hasFindings ? "FINDING" : "NOT_CHECKED";
}

/** Counts over STANDARD_AREAS. `satisfactory` counts every marked area (with or without notes). */
export function areaSummary(marks: AreaMarkLite[], findings: AreaFindingLite[]): AreaSummary {
  let satisfactory = 0;
  let withNotes = 0;
  for (const a of STANDARD_AREAS) {
    const s = areaState(a.code, marks, findings);
    if (s === "SATISFACTORY" || s === "SATISFACTORY_WITH_NOTES") satisfactory++;
    if (s === "SATISFACTORY_WITH_NOTES") withNotes++;
  }
  const total = STANDARD_AREAS.length;
  return { total, satisfactory, withNotes, unmarked: total - satisfactory };
}

export function unmarkedMessage(n: number): string {
  return n === 1 ? "1 area is not yet marked satisfactory" : `${n} areas are not yet marked satisfactory`;
}

/** Error message when the outcome cannot be recorded yet, or null. Only PASSED has an area rule. */
export function canRecordOutcome(outcome: string, marks: AreaMarkLite[]): string | null {
  if (outcome !== "PASSED") return null;
  const marked = new Set(marks.map((m) => m.areaCode));
  const n = STANDARD_AREAS.filter((a) => !marked.has(a.code)).length;
  return n > 0 ? unmarkedMessage(n) : null;
}

export function isStandardArea(code: string): boolean {
  return STANDARD_AREAS.some((a) => a.code === code);
}
