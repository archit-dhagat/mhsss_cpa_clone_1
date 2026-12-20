import { z } from "zod";
import { normaliseContentId } from "./match";
import { STAFF_POSITIONS, type EnrollmentRow, type StaffPosition } from "./types";

// CSV parsing for workforce training:
//   1. Coursera's enrolment report export (progress), and
//   2. the provider's staff roster upload.
// Column names are matched loosely (case, spaces and punctuation ignored) and
// column order does not matter. The Coursera header names below are the
// expected ones and are not confirmed against a live export.

export interface CsvLineError {
  line: number; // 1-based line in the file (header is line 1)
  field?: string;
  message: string;
}

/** RFC 4180-style parser: quoted fields, "" escapes, commas and newlines inside quotes, CRLF, BOM. */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += ch;
      continue;
    }
    if (ch === '"' && field === "") quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

const headerKey = (h: string) => h.trim().toLowerCase().replace(/[^a-z0-9]/g, "");

function indexColumns<K extends string>(header: string[], aliases: Record<K, string[]>): Partial<Record<K, number>> {
  const keys = header.map(headerKey);
  const out: Partial<Record<K, number>> = {};
  for (const [field, names] of Object.entries(aliases) as [K, string[]][]) {
    const idx = keys.findIndex((k) => names.includes(k));
    if (idx >= 0) out[field] = idx;
  }
  return out;
}

const isBlankRow = (cells: string[]) => cells.every((c) => c.trim() === "");

// ── Coursera enrolment report ──────────────────────────────────────────

const ENROLMENT_COLUMNS = {
  externalId: ["externalid", "learnerexternalid", "userexternalid"],
  email: ["email", "emailaddress", "learneremail", "useremail"],
  contentId: ["contentid", "courseslug", "courseid", "specializationslug", "contentslug", "slug"],
  contentType: ["contenttype", "type"],
  overallProgress: ["overallprogress", "progress", "courseprogress", "percentcomplete"],
  isCompleted: ["completed", "iscompleted", "completionstatus"],
  completedAt: ["completiontime", "completedat", "completiondate", "completedtime"],
  lastActivityAt: ["lastactivitytime", "lastactivityat", "lastcourseactivitytime", "lastactivity"],
  grade: ["grade", "coursegrade"],
} as const;

type EnrolmentField = keyof typeof ENROLMENT_COLUMNS;

/** Epoch seconds or ms, or a date string → epoch ms. Empty → null. Invalid → NaN. */
export function parseTime(v: string): number | null {
  const s = v.trim();
  if (!s) return null;
  if (/^\d+(\.\d+)?$/.test(s)) {
    const n = Number(s);
    return n < 1e11 ? Math.round(n * 1000) : Math.round(n);
  }
  const t = Date.parse(s);
  return Number.isNaN(t) ? NaN : t;
}

function parseBool(v: string): boolean | null {
  const s = v.trim().toLowerCase();
  if (["yes", "y", "true", "1", "completed", "complete"].includes(s)) return true;
  if (["no", "n", "false", "0", "", "in progress", "not completed", "incomplete"].includes(s)) return false;
  return null;
}

function parseProgress(v: string): number | null {
  const s = v.trim().replace(/%$/, "").trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 && n <= 100 ? n : NaN;
}

export interface EnrollmentCsvResult {
  rows: EnrollmentRow[];
  errors: CsvLineError[];
}

export function parseEnrollmentCsv(text: string): EnrollmentCsvResult {
  const table = parseCsv(text);
  const errors: CsvLineError[] = [];
  if (!table.length) return { rows: [], errors: [{ line: 1, message: "The file is empty." }] };

  const col = indexColumns<EnrolmentField>(table[0], ENROLMENT_COLUMNS as unknown as Record<EnrolmentField, string[]>);
  if (col.contentId === undefined) errors.push({ line: 1, field: "Content Id", message: "Missing a content id or course slug column." });
  if (col.externalId === undefined && col.email === undefined) {
    errors.push({ line: 1, field: "External Id", message: "Missing an External Id (or Email) column." });
  }
  if (errors.length) return { rows: [], errors };

  const rows: EnrollmentRow[] = [];
  table.slice(1).forEach((cells, i) => {
    const line = i + 2;
    if (isBlankRow(cells)) return;
    const get = (f: EnrolmentField) => (col[f] === undefined ? "" : (cells[col[f]!] ?? "").trim());

    const rawContent = get("contentId");
    const externalId = get("externalId");
    const email = get("email");
    if (!rawContent) return void errors.push({ line, field: "Content Id", message: "Content id is empty." });
    if (!externalId && !email) return void errors.push({ line, field: "External Id", message: "Needs an External Id or an Email." });

    const typeCell = get("contentType").toLowerCase();
    const contentType: EnrollmentRow["contentType"] =
      typeCell.startsWith("spec") || typeCell === "s12n" || /^(specialization|s12n)~/i.test(rawContent)
        ? "Specialization"
        : "Course";

    const progress = parseProgress(get("overallProgress"));
    if (Number.isNaN(progress)) return void errors.push({ line, field: "Overall Progress", message: "Progress must be a number from 0 to 100." });

    const completedCell = get("isCompleted");
    const completed = parseBool(completedCell);
    if (completed === null) return void errors.push({ line, field: "Completed", message: `Unrecognised completed value "${completedCell}".` });

    const completedAt = parseTime(get("completedAt"));
    const lastActivityAt = parseTime(get("lastActivityAt"));
    if (Number.isNaN(completedAt)) return void errors.push({ line, field: "Completion Time", message: "Completion time is not a date." });
    if (Number.isNaN(lastActivityAt)) return void errors.push({ line, field: "Last Activity Time", message: "Last activity time is not a date." });

    const gradeCell = get("grade");
    const grade = gradeCell === "" ? null : Number(gradeCell.replace(/%$/, ""));

    rows.push({
      externalId,
      contentId: normaliseContentId(rawContent),
      contentType,
      overallProgress: contentType === "Specialization" ? null : progress,
      isCompleted: completed || progress === 100,
      completedAt,
      lastActivityAt,
      grade: grade !== null && Number.isFinite(grade) ? grade : null,
      email: email || null,
    });
  });

  return { rows, errors };
}

// ── Provider staff roster ──────────────────────────────────────────────

const ROSTER_COLUMNS = {
  fullName: ["fullname", "name", "staffname"],
  email: ["email", "emailaddress"],
  phone: ["phone", "phonenumber", "telephone", "mobile"],
  position: ["position", "role", "jobtitle"],
  startDate: ["startdate", "started", "datestarted", "startedon"],
} as const;

type RosterField = keyof typeof ROSTER_COLUMNS;

/** YYYY-MM-DD or DD/MM/YYYY (day first, as used in Guyana) → Date at UTC midnight. */
export function parseRosterDate(v: string): Date | null {
  const s = v.trim();
  let y: number, m: number, d: number;
  let match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  if (match) [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  else if ((match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s))) [d, m, y] = [Number(match[1]), Number(match[2]), Number(match[3])];
  else return null;
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? date : null;
}

export const rosterRowSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required.").max(120, "Full name is too long."),
  email: z
    .string()
    .trim()
    .max(200)
    .email("Email is not valid.")
    .transform((e) => e.toLowerCase())
    .optional(),
  phone: z
    .string()
    .trim()
    .max(30, "Phone is too long.")
    .regex(/^[+\d][\d\s()-]*$/, "Phone is not valid.")
    .optional(),
  position: z.preprocess(
    (v) => (typeof v === "string" ? v.trim().toUpperCase() : v),
    z.enum(STAFF_POSITIONS, { errorMap: () => ({ message: `Position must be one of ${STAFF_POSITIONS.join(", ")}.` }) })
  ),
  startDate: z
    .string()
    .transform((v, ctx) => {
      const d = parseRosterDate(v);
      if (!d) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Start date must be YYYY-MM-DD or DD/MM/YYYY." });
        return z.NEVER;
      }
      if (d.getTime() > Date.now()) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Start date cannot be in the future." });
        return z.NEVER;
      }
      return d;
    }),
});

export interface RosterRow {
  fullName: string;
  email?: string;
  phone?: string;
  position: StaffPosition;
  startDate: Date;
}

export interface RosterCsvResult {
  rows: RosterRow[];
  errors: CsvLineError[];
}

const ROSTER_LABEL: Record<RosterField, string> = {
  fullName: "Full name",
  email: "Email",
  phone: "Phone",
  position: "Position",
  startDate: "Start date",
};

export const ROSTER_TEMPLATE_HEADER = "Full name,Email,Phone,Position,Start date";

export function parseRosterCsv(text: string, maxRows = 200): RosterCsvResult {
  const table = parseCsv(text);
  const errors: CsvLineError[] = [];
  if (!table.length) return { rows: [], errors: [{ line: 1, message: "The file is empty." }] };

  const col = indexColumns<RosterField>(table[0], ROSTER_COLUMNS as unknown as Record<RosterField, string[]>);
  for (const f of ["fullName", "position", "startDate"] as const) {
    if (col[f] === undefined) errors.push({ line: 1, field: ROSTER_LABEL[f], message: `Missing the "${ROSTER_LABEL[f]}" column.` });
  }
  if (errors.length) return { rows: [], errors };

  const body = table.slice(1);
  if (body.filter((c) => !isBlankRow(c)).length > maxRows) {
    return { rows: [], errors: [{ line: 1, message: `Upload at most ${maxRows} staff at a time.` }] };
  }

  const rows: RosterRow[] = [];
  const seenEmails = new Map<string, number>();
  body.forEach((cells, i) => {
    const line = i + 2;
    if (isBlankRow(cells)) return;
    const get = (f: RosterField) => {
      const v = col[f] === undefined ? "" : (cells[col[f]!] ?? "").trim();
      return v === "" ? undefined : v;
    };
    const parsed = rosterRowSchema.safeParse({
      fullName: get("fullName") ?? "",
      email: get("email"),
      phone: get("phone"),
      position: get("position") ?? "",
      startDate: get("startDate") ?? "",
    });
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const f = issue.path[0] as RosterField | undefined;
        errors.push({ line, field: f ? ROSTER_LABEL[f] : undefined, message: issue.message });
      }
      return;
    }
    const row = parsed.data as RosterRow;
    if (row.email) {
      const first = seenEmails.get(row.email);
      if (first) return void errors.push({ line, field: "Email", message: `Same email as line ${first}.` });
      seenEmails.set(row.email, line);
    }
    rows.push(row);
  });

  return { rows, errors };
}
