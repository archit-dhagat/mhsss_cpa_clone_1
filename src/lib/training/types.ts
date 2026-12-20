// Shared types for workforce training (Coursera or the demo mock provider).
// Pure types only: safe to import from the seed, server code and unit tests.

export const STAFF_POSITIONS = ["DIRECTOR", "CAREGIVER", "ASSISTANT", "COOK", "OTHER"] as const;
export type StaffPosition = (typeof STAFF_POSITIONS)[number];

export const STAFF_STATUSES = ["ACTIVE", "LEFT"] as const;
export type StaffStatus = (typeof STAFF_STATUSES)[number];

export const TRAINING_STATES = ["NOT_INVITED", "INVITED", "MEMBER", "REMOVED"] as const;
export type TrainingState = (typeof TRAINING_STATES)[number];

export type ContentKind = "COURSE" | "SPECIALIZATION";
export type RecordSource = "MOCK" | "CSV" | "API" | "MANUAL";
export type MatchedBy = "EXTERNAL_ID" | "EMAIL_CONFIRMED" | "MANUAL";
export type SyncMode = "MOCK" | "CSV" | "API";

/**
 * One progress row, mirroring a Coursera `enrollmentReports` row
 * (one row per learner x content). Times are epoch milliseconds.
 * `email` only arrives through a CSV export; the API report has none.
 */
export interface EnrollmentRow {
  externalId: string;
  contentId: string;
  contentType: "Course" | "Specialization";
  overallProgress?: number | null; // 0–100, Course rows only
  isCompleted: boolean;
  completedAt?: number | null;
  lastActivityAt?: number | null;
  grade?: number | null;
  email?: string | null;
}

export type UnmatchedReason = "UNKNOWN_EXTERNAL_ID" | "UNKNOWN_CONTENT";

/**
 * A row the matcher could not apply. Stored as a JSON array on
 * TrainingSyncRun.unmatched (by applySync and by the seed) for the admin to
 * resolve. An email suggestion is never applied automatically.
 */
export interface UnmatchedEntry {
  row: EnrollmentRow;
  reason: UnmatchedReason;
  suggestion?: { staffId: string; by: "EMAIL" };
}
