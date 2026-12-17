import type { Role } from "./session";

/*
 * Saved application drafts: one per signed-in user and kind. The draft is the
 * wizard's own state as opaque JSON; business rules are checked only on Submit.
 * Pure helpers here (no database), so the API rules are unit-testable.
 */

export const DRAFT_KINDS = ["LICENCE", "ADOPTION", "SUBSIDY"] as const;
export type DraftKind = (typeof DRAFT_KINDS)[number];

interface KindInfo {
  /** Roles that may hold this kind of draft: the same allow-list as the form's submit route. */
  roles: readonly Role[];
  /** Number of wizard steps, so a saved step is always 0..steps-1. */
  steps: number;
  label: string;
  href: string;
}

export const DRAFT_KIND_INFO: Record<DraftKind, KindInfo> = {
  LICENCE: { roles: ["APPLICANT", "ADMIN"], steps: 6, label: "Licence application", href: "/applicant/apply" },
  ADOPTION: { roles: ["PARENT"], steps: 7, label: "Adoption or foster care application", href: "/adoption/apply" },
  SUBSIDY: { roles: ["PARENT"], steps: 5, label: "Childcare subsidy application", href: "/parent/subsidy/apply" },
};

/** Every role that may hold some kind of draft (the API's first gate). */
export const DRAFT_ROLES: readonly Role[] = Array.from(
  new Set(DRAFT_KINDS.flatMap((k) => DRAFT_KIND_INFO[k].roles))
);

/** Largest draft body accepted, in bytes of the raw request text. */
export const MAX_DRAFT_BYTES = 64 * 1024;

/** The kind from the URL segment ("adoption" or "ADOPTION"), or null if unknown. */
export function parseDraftKind(raw: string | null | undefined): DraftKind | null {
  const k = String(raw ?? "").toUpperCase();
  return (DRAFT_KINDS as readonly string[]).includes(k) ? (k as DraftKind) : null;
}

export function canHoldDraft(role: Role, kind: DraftKind): boolean {
  return DRAFT_KIND_INFO[kind].roles.includes(role);
}

export type DraftBody = { step: number; data: Record<string, unknown> };

/**
 * Parse a PUT body from its raw text. The size cap is checked on the bytes
 * before JSON.parse. Only `step` and `data` are read: any other key (a userId,
 * for one) is ignored, because the owner always comes from the session.
 */
export function parseDraftBody(
  raw: string,
  kind: DraftKind
): { ok: true; body: DraftBody } | { ok: false; status: 400 | 413; error: string } {
  if (new TextEncoder().encode(raw).length > MAX_DRAFT_BYTES) {
    return { ok: false, status: 413, error: "Draft is too large" };
  }
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { ok: false, status: 400, error: "Invalid JSON" };
  }
  if (!isPlainObject(json)) return { ok: false, status: 400, error: "Invalid input" };
  const { step, data } = json;
  if (typeof step !== "number" || !Number.isInteger(step) || step < 0 || step >= DRAFT_KIND_INFO[kind].steps) {
    return { ok: false, status: 400, error: "Invalid step" };
  }
  if (!isPlainObject(data)) return { ok: false, status: 400, error: "Invalid data" };
  return { ok: true, body: { step, data } };
}

/** The unique key of a user's draft: always the session's own user id. */
export function draftKey(userId: string, kind: DraftKind) {
  return { userId_kind: { userId, kind } };
}

export function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Saved step, clamped to the wizard's range. */
export function clampStep(step: unknown, kind: DraftKind): number {
  const n = typeof step === "number" && Number.isInteger(step) ? step : 0;
  return Math.min(Math.max(n, 0), DRAFT_KIND_INFO[kind].steps - 1);
}

/** What a dashboard card needs; no answers are sent to the page. */
export interface DraftSummary {
  kind: DraftKind;
  step: number;
  steps: number;
  label: string;
  href: string;
  updatedAt: string;
  /** Saved time formatted on the server, like the rest of the page (avoids a hydration mismatch). */
  savedLabel: string;
}
