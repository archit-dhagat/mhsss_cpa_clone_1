// External check rules (Guyana Fire Service, public health, optional building
// approval). A result is recorded once; a correction goes through "Change
// result" with a reason. Pure functions: shared by the API route, the case
// page and unit tests.

import { AGENCY_LABEL } from "@/lib/standards";

export interface CheckLike {
  agency: string;
  status: string;
}

/** Checks opened when an application is sent for external checks. */
export const DEFAULT_AGENCIES = ["FIRE_SERVICE", "PUBLIC_HEALTH"] as const;

/** Display order: Fire Service, public health, then building approval. */
export const AGENCY_ORDER = Object.keys(AGENCY_LABEL);

export function agencyLabel(agency: string): string {
  return AGENCY_LABEL[agency] ?? agency;
}

/** Short name used in case history notes. */
export function agencyShortLabel(agency: string): string {
  if (agency === "FIRE_SERVICE") return "Fire Service";
  if (agency === "PUBLIC_HEALTH") return "Public health";
  if (agency === "BUILDING") return "Building";
  return agency;
}

export function resultLabel(status: string): string {
  if (status === "PASSED") return "Passed";
  if (status === "FAILED") return "Failed";
  return "Waiting";
}

/** True once a check has a result (passed or failed). */
export function isRecorded(status: string): boolean {
  return status === "PASSED" || status === "FAILED";
}

function byAgencyOrder(a: string, b: string): number {
  const ia = AGENCY_ORDER.indexOf(a);
  const ib = AGENCY_ORDER.indexOf(b);
  return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
}

/** Agencies still awaiting a result, in display order. With no checks yet, the default pair. */
export function openChecks(checks: CheckLike[]): string[] {
  if (checks.length === 0) return [...DEFAULT_AGENCIES];
  return checks.filter((c) => !isRecorded(c.status)).map((c) => c.agency).sort(byAgencyOrder);
}

export function allRecorded(checks: CheckLike[]): boolean {
  return checks.length > 0 && checks.every((c) => isRecorded(c.status));
}

export function allPassed(checks: CheckLike[]): boolean {
  return checks.length > 0 && checks.every((c) => c.status === "PASSED");
}

export const ALREADY_RECORDED = "This check already has a result. Use Change result.";
export const FAILED_NOTE_REQUIRED = "Add a note explaining why the check failed";
export const REASON_REQUIRED = "Give a reason for the change";
export const NOTHING_CHANGED = "Nothing has changed";
export const NOT_RECORDED = "This check has no result yet. Use Record check result.";

function noteOk(notes: string | null | undefined): boolean {
  return (notes ?? "").trim().length >= 2;
}

/** A first result may be saved only when the check is missing or still awaiting one. */
export function validateRecord(current: CheckLike | null | undefined, next: { result: string; notes?: string | null }): string | null {
  if (current && current.status !== "PENDING") return ALREADY_RECORDED;
  if (next.result === "FAILED" && !noteOk(next.notes)) return FAILED_NOTE_REQUIRED;
  return null;
}

export interface CheckState {
  status: string;
  /** Date of the check as YYYY-MM-DD, or null. */
  completedOn: string | null;
  reference: string | null;
  notes: string | null;
}

export interface CheckChange {
  result: string;
  /** YYYY-MM-DD; omitted keeps the current date. */
  checkedOn?: string | null;
  /** Omitted keeps the current number; an empty string clears it. */
  reference?: string | null;
  reason?: string | null;
  /** Omitted keeps the current note. */
  notes?: string | null;
}

/** What the check will look like after the change (reference and note normalised). */
export function applyChange(current: CheckState, next: CheckChange): CheckState {
  return {
    status: next.result,
    completedOn: next.checkedOn ? next.checkedOn : current.completedOn,
    reference: next.reference === undefined || next.reference === null ? current.reference : next.reference.trim() || null,
    notes: next.notes === undefined || next.notes === null ? current.notes : next.notes.trim() || null,
  };
}

/** Error text for a "Change result" request, or null when it may be saved. */
export function validateChange(current: CheckState, next: CheckChange): string | null {
  if (!isRecorded(current.status)) return NOT_RECORDED;
  const reason = (next.reason ?? "").trim();
  if (reason.length < 2 || reason.length > 500) return REASON_REQUIRED;
  if (!isRecorded(next.result)) return "Choose Passed or Failed";
  const after = applyChange(current, next);
  if (after.status === "FAILED" && !noteOk(after.notes)) return FAILED_NOTE_REQUIRED;
  if (
    after.status === current.status &&
    after.completedOn === current.completedOn &&
    (after.reference ?? null) === (current.reference ?? null)
  ) {
    return NOTHING_CHANGED;
  }
  return null;
}

/** Local calendar date as YYYY-MM-DD (check dates are stored at local noon). */
export function dateKey(d: Date | null | undefined): string | null {
  if (!d) return null;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
