// Unmatched sync rows awaiting the admin (TrainingSyncRun.unmatched).
// Pure helpers so the resolve logic can be unit tested without a database.

import { createHash } from "node:crypto";
import type { UnmatchedEntry } from "@/lib/training/types";

/**
 * Identifies the same learner and content across runs. Hashed, because it is
 * sent to the browser and must not carry the learner's email.
 */
export function entryFingerprint(e: UnmatchedEntry): string {
  const r = e.row;
  const key = [(r.externalId ?? "").trim(), (r.email ?? "").trim().toLowerCase(), (r.contentId ?? "").trim()].join("|");
  return createHash("sha256").update(key).digest("hex").slice(0, 32);
}

/** Reads a stored JSON value defensively: anything malformed is dropped. */
export function parseUnmatched(json: unknown): UnmatchedEntry[] {
  if (!Array.isArray(json)) return [];
  return json.filter(
    (e): e is UnmatchedEntry =>
      !!e &&
      typeof e === "object" &&
      !!(e as UnmatchedEntry).row &&
      typeof (e as UnmatchedEntry).row === "object" &&
      typeof (e as UnmatchedEntry).row.contentId === "string" &&
      ((e as UnmatchedEntry).reason === "UNKNOWN_EXTERNAL_ID" || (e as UnmatchedEntry).reason === "UNKNOWN_CONTENT")
  );
}

export interface OpenEntry {
  runId: string;
  index: number; // position in that run's stored array
  fingerprint: string;
  entry: UnmatchedEntry;
}

/**
 * Open entries across runs (pass runs newest first). The same learner and
 * content appearing in several runs is shown once, from the newest run.
 */
export function openEntries(runs: { id: string; unmatched: unknown }[]): OpenEntry[] {
  const seen = new Set<string>();
  const out: OpenEntry[] = [];
  for (const run of runs) {
    const raw = Array.isArray(run.unmatched) ? run.unmatched : [];
    raw.forEach((e, index) => {
      const [entry] = parseUnmatched([e]);
      if (!entry) return;
      const fingerprint = entryFingerprint(entry);
      if (seen.has(fingerprint)) return;
      seen.add(fingerprint);
      out.push({ runId: run.id, index, fingerprint, entry });
    });
  }
  return out;
}

/** The stored array without every entry for that fingerprint. Malformed items are kept as they were. */
export function withoutFingerprint(json: unknown, fingerprint: string): { next: unknown[]; removed: number } {
  const raw = Array.isArray(json) ? json : [];
  const next = raw.filter((e) => {
    const [entry] = parseUnmatched([e]);
    return !entry || entryFingerprint(entry) !== fingerprint;
  });
  return { next, removed: raw.length - next.length };
}
