import { z } from "zod";
import { STAFF_POSITIONS } from "@/lib/training/types";
import { parseCsv, parseRosterDate, rosterRowSchema, type CsvLineError } from "@/lib/training/csv";

// Pure rules for the provider's staff and training screens and routes.
// No Prisma or server-only imports: shared by route handlers, the client
// roster and unit tests.

// ── Certificate verify links ───────────────────────────────────────────

const COURSERA_HOSTS = new Set(["coursera.org", "www.coursera.org"]);
const VERIFY_PREFIXES = ["/verify/", "/account/accomplishments/"];

/**
 * A Coursera certificate link: https, host coursera.org or www.coursera.org,
 * no credentials or port, path /verify/<id> or /account/accomplishments/<...>.
 */
export function isCourseraVerifyUrl(value: string): boolean {
  const s = value.trim();
  if (!s || s.length > 500) return false;
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    return false;
  }
  if (u.protocol !== "https:") return false;
  if (u.username || u.password || u.port) return false;
  if (!COURSERA_HOSTS.has(u.hostname.toLowerCase())) return false;
  const prefix = VERIFY_PREFIXES.find((p) => u.pathname.startsWith(p));
  if (!prefix) return false;
  const rest = u.pathname.slice(prefix.length).replace(/\/+$/, "");
  return /^[A-Za-z0-9_~.\-/]+$/.test(rest) && /[A-Za-z0-9]/.test(rest);
}

// ── Invite eligibility ─────────────────────────────────────────────────

export interface InviteCandidate {
  status: string; // ACTIVE | LEFT
  trainingState: string; // NOT_INVITED | INVITED | MEMBER | REMOVED
  email: string | null;
}

/** Why this person cannot be invited, or null when they can. */
export function inviteBlockReason(s: InviteCandidate): string | null {
  if (s.status !== "ACTIVE") return "This person has left the centre.";
  if (s.trainingState === "INVITED") return "Already invited.";
  if (s.trainingState === "MEMBER") return "Already a member of the programme.";
  if (!s.email) return "Add an email address first.";
  return null;
}

/** Only an active person can be edited, marked as left or given a certificate. */
export function isEditable(s: { status: string }): boolean {
  return s.status === "ACTIVE";
}

/** Leaving the centre ends the programme membership for these states. */
export function needsProviderRemoval(trainingState: string): boolean {
  return trainingState === "INVITED" || trainingState === "MEMBER";
}

// ── Request bodies ─────────────────────────────────────────────────────

/** POST /api/training/staff: one roster row plus the centre. */
export const staffCreateSchema = z
  .object({
    facilityId: z.string().trim().min(1).max(60),
    fullName: rosterRowSchema.shape.fullName,
    email: z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), rosterRowSchema.shape.email),
    phone: z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), rosterRowSchema.shape.phone),
    position: rosterRowSchema.shape.position,
    startDate: rosterRowSchema.shape.startDate,
  })
  .strict();

function pastOrTodayDate(label: string) {
  return z.string().transform((v, ctx) => {
    const d = parseRosterDate(v);
    if (!d) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${label} must be YYYY-MM-DD or DD/MM/YYYY.` });
      return z.NEVER;
    }
    if (d.getTime() > Date.now()) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${label} cannot be in the future.` });
      return z.NEVER;
    }
    return d;
  });
}

/**
 * PATCH /api/training/staff/[id]. Only these fields; facility, external id,
 * training state and consent never change through it. An empty email or
 * phone clears it.
 */
export const staffPatchSchema = z
  .object({
    fullName: rosterRowSchema.shape.fullName.optional(),
    email: z.union([z.literal(""), z.null(), z.string().trim().max(200).email("Email is not valid.")]).optional(),
    phone: z
      .union([z.literal(""), z.null(), z.string().trim().max(30, "Phone is too long.").regex(/^[+\d][\d\s()-]*$/, "Phone is not valid.")])
      .optional(),
    position: z
      .preprocess((v) => (typeof v === "string" ? v.trim().toUpperCase() : v), z.enum(STAFF_POSITIONS))
      .optional(),
    startDate: pastOrTodayDate("Start date").optional(),
    status: z.literal("LEFT").optional(),
    endDate: pastOrTodayDate("End date").optional(),
  })
  .strict()
  .refine((d) => Object.keys(d).length > 0, "Nothing to change.")
  .refine((d) => d.endDate === undefined || d.status === "LEFT", { message: "End date is only for leaving.", path: ["endDate"] });

export const inviteSchema = z.object({ consent: z.literal(true) }).strict();

export const importSchema = z
  .object({
    facilityId: z.string().trim().min(1).max(60),
    csv: z.string().min(1, "The file is empty.").max(200_000, "The file is too large."),
  })
  .strict();

export const certificateSchema = z
  .object({
    staffId: z.string().trim().min(1).max(60),
    courseId: z.string().trim().min(1).max(60),
    verifyUrl: z
      .string()
      .trim()
      .refine(isCourseraVerifyUrl, "Use a coursera.org/verify/... or coursera.org/account/accomplishments/... link."),
  })
  .strict();

/** First zod issue as a short message for the form. */
export function firstIssue(error: z.ZodError): { error: string; field?: string } {
  const issue = error.issues[0];
  const field = issue?.path[0];
  return { error: issue?.message ?? "Please check the form.", field: typeof field === "string" ? field : undefined };
}

/** Empty string or null → null; otherwise the trimmed (lower-cased for email) value. */
export function cleanOptional(v: string | null | undefined, lower = false): string | null | undefined {
  if (v === undefined) return undefined;
  if (v === null || v.trim() === "") return null;
  return lower ? v.trim().toLowerCase() : v.trim();
}

/**
 * File line numbers of the rows parseRosterCsv accepted, in order: the
 * non-blank body lines that carry no error. Lets a later check (such as an
 * email already on the roster) report the right line.
 */
export function validRowLines(csv: string, errors: CsvLineError[]): number[] {
  const bad = new Set(errors.map((e) => e.line));
  const lines: number[] = [];
  parseCsv(csv)
    .slice(1)
    .forEach((cells, i) => {
      const line = i + 2;
      if (cells.every((c) => c.trim() === "") || bad.has(line)) return;
      lines.push(line);
    });
  return lines;
}

// ── Per-course progress shown to the owner ─────────────────────────────

export type CourseProgressState = "COMPLETED" | "AWAITING_CHECK" | "IN_PROGRESS" | "NOT_STARTED";

export interface CourseRecordLike {
  overallProgress: number | null;
  isCompleted: boolean;
  source: string;
  verifiedById: string | null;
}

/** One person's state on one course, as the roster detail shows it. */
export function courseProgressState(r: CourseRecordLike | undefined): CourseProgressState {
  if (!r) return "NOT_STARTED";
  if (r.source === "MANUAL" && !r.verifiedById) return "AWAITING_CHECK";
  if (r.isCompleted) return "COMPLETED";
  if ((r.overallProgress ?? 0) > 0) return "IN_PROGRESS";
  return "NOT_STARTED";
}
