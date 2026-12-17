// Police clearance flags for adoption / foster cases. Pure: no database.
//
// Linking (BackgroundCheck has no case or applicant id):
//   - ACCOUNT: the check's subject is the case account holder
//     (AdoptionApplication.applicantUserId === BackgroundCheck.subjectId).
//   - EMAIL: the check's subject's account email equals an email typed on the
//     application for a named applicant (exact, case-insensitive).
// Names are never matched: a wrong "Not cleared" against a person is worse
// than a missed link. A person with no check on file is not flagged, because
// co-applicants usually have no account to hold one.
import {
  CLEARANCE_LABEL,
  clearanceStage,
  type ClearanceStage,
} from "@/app/regulator/background-checks/clearance";

export type ClearanceCheckRow = {
  id: string;
  subjectId: string;
  status: string;
  appliedAt: Date;
  subject: { name: string; email: string };
};

export type ClearanceFlag = {
  checkId: string;
  name: string;
  stage: ClearanceStage;
  label: string;
  basis: "ACCOUNT" | "EMAIL";
};

/** Statuses that need the officer to acknowledge clearance flags first. */
export const CLEARANCE_GATED_STATUSES = ["APPROVED", "APPROVED_CARER"] as const;

export function needsClearanceAck(toStatus: string): boolean {
  return (CLEARANCE_GATED_STATUSES as readonly string[]).includes(toStatus);
}

export function normaliseEmail(e: string | null | undefined): string | null {
  const v = e?.trim().toLowerCase();
  return v ? v : null;
}

/**
 * Latest check per linked person; flag it unless the police cleared them.
 * Older results are ignored once a newer check exists for the same person.
 */
export function clearanceFlags(
  checks: ClearanceCheckRow[],
  accountUserId: string,
  applicantEmails: (string | null | undefined)[]
): ClearanceFlag[] {
  const emails = new Set(applicantEmails.map(normaliseEmail).filter((x): x is string => !!x));
  const latest = new Map<string, ClearanceCheckRow>();
  for (const c of checks) {
    const linked = c.subjectId === accountUserId || emails.has(normaliseEmail(c.subject.email) ?? "");
    if (!linked) continue;
    const prev = latest.get(c.subjectId);
    if (!prev || c.appliedAt > prev.appliedAt) latest.set(c.subjectId, c);
  }
  const flags: ClearanceFlag[] = [];
  for (const c of Array.from(latest.values())) {
    const stage = clearanceStage(c.status);
    if (stage === "CLEARED") continue;
    flags.push({
      checkId: c.id,
      name: c.subject.name,
      stage,
      label: CLEARANCE_LABEL[stage],
      basis: c.subjectId === accountUserId ? "ACCOUNT" : "EMAIL",
    });
  }
  return flags.sort((a, b) => a.name.localeCompare(b.name));
}

/** One-line history note recording what the officer acknowledged. */
export function clearanceAckNote(flags: ClearanceFlag[]): string {
  return `Police clearance reviewed by the officer: ${flags.map((f) => `${f.name} (${f.label})`).join(", ")}`;
}
