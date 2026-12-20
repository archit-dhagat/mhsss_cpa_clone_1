// CSV export of workforce training for CPA officers. Pure functions only, so
// they can be unit tested without a database.
//
// Data minimisation: the export carries no email or phone number.
// Formula injection: a text value starting with = + - @ (or a tab / carriage
// return) is prefixed with ' so spreadsheet software shows it as text.

import { staffSummary, type SummaryCourse, type SummaryRecord } from "@/lib/training/summary";
import { POSITION_LABEL, STAFF_STATUS_LABEL, TRAINING_STATE_LABEL, label } from "./labels";

const FORMULA_START = /^[=+\-@\t\r]/;

/** One CSV cell: formula guard first, then RFC 4180 quoting. */
export function csvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
  let s = value;
  if (FORMULA_START.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) || s !== s.trim() ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: (string | number | null | undefined)[][]): string {
  return rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

export const EXPORT_HEADER = [
  "Centre",
  "Region",
  "Name",
  "Position",
  "Status",
  "Training state",
  "Courses completed",
  "Courses applicable",
  "Last activity",
] as const;

export interface ExportStaff {
  fullName: string;
  position: string;
  status: string;
  trainingState: string;
  facilityId: string;
  facility: { name: string; regionId: string };
  records: (SummaryRecord & { lastActivityAt: Date | null })[];
}

const isoDate = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");

/** Header plus one row per staff member, ordered by centre then name. */
export function exportTable(
  staff: ExportStaff[],
  courses: SummaryCourse[],
  regionName: (regionId: string) => string
): (string | number)[][] {
  const sorted = [...staff].sort(
    (a, b) => a.facility.name.localeCompare(b.facility.name) || a.fullName.localeCompare(b.fullName)
  );
  const rows = sorted.map((s) => {
    const sum = staffSummary({ id: "", facilityId: s.facilityId, position: s.position, status: s.status, trainingState: s.trainingState, records: s.records }, courses);
    const last = s.records.reduce<Date | null>(
      (acc, r) => (r.lastActivityAt && (!acc || r.lastActivityAt > acc) ? r.lastActivityAt : acc),
      null
    );
    return [
      s.facility.name,
      regionName(s.facility.regionId),
      s.fullName,
      label(POSITION_LABEL, s.position),
      label(STAFF_STATUS_LABEL, s.status),
      label(TRAINING_STATE_LABEL, s.trainingState),
      sum.completed,
      sum.applicable,
      isoDate(last),
    ];
  });
  return [[...EXPORT_HEADER], ...rows];
}
