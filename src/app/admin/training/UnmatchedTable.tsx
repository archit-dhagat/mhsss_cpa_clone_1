"use client";

import { Check, X } from "lucide-react";
import { ConfirmAction, postJson } from "@/components/staff/ConfirmAction";
import { EmptyState } from "@/components/ui/empty-state";

export interface UnmatchedRow {
  runId: string;
  index: number;
  fingerprint: string;
  externalId: string;
  courseTitle: string | null;
  contentId: string;
  reason: "UNKNOWN_EXTERNAL_ID" | "UNKNOWN_CONTENT";
  suggestion: { name: string; centre: string } | null;
}

const resolve = (r: UnmatchedRow, action: "confirm" | "dismiss") =>
  postJson("/api/admin/training/unmatched/resolve", { runId: r.runId, index: r.index, fingerprint: r.fingerprint, action });

export function UnmatchedTable({ rows }: { rows: UnmatchedRow[] }) {
  if (rows.length === 0) return <EmptyState icon={<Check />} title="No unmatched rows" />;
  return (
    <div className="card overflow-hidden">
      <div className="w-full overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">External id</th>
              <th scope="col">Course</th>
              <th scope="col">Suggested match</th>
              <th scope="col">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={`${r.runId}-${r.index}`}>
                <td className="font-mono text-[0.9375rem]">{r.externalId || "—"}</td>
                <td>
                  {r.courseTitle ?? <span className="font-mono text-[0.9375rem]">{r.contentId}</span>}
                  {r.reason === "UNKNOWN_CONTENT" && <div className="text-sm text-warning-700">Not in the course list</div>}
                </td>
                <td>
                  {r.suggestion ? (
                    <>
                      <span className="font-semibold text-foreground">{r.suggestion.name}</span>
                      <div className="text-sm text-muted">{r.suggestion.centre}</div>
                    </>
                  ) : (
                    <span className="text-muted">None</span>
                  )}
                </td>
                <td>
                  <div className="flex flex-wrap justify-end gap-2">
                    {r.suggestion && r.reason === "UNKNOWN_EXTERNAL_ID" && r.courseTitle && (
                      <ConfirmAction
                        label="Confirm match"
                        size="sm"
                        icon={<Check aria-hidden="true" />}
                        title="Confirm match"
                        description={`${r.externalId} → ${r.suggestion.name} · ${r.courseTitle}`}
                        confirmLabel="Confirm match"
                        successMessage="Match confirmed"
                        onConfirm={() => resolve(r, "confirm")}
                        testId={`confirm-${r.index}-${r.runId}`}
                      />
                    )}
                    <ConfirmAction
                      label="Dismiss"
                      size="sm"
                      variant="secondary"
                      icon={<X aria-hidden="true" />}
                      title="Dismiss row"
                      description={`${r.externalId || "—"} · ${r.courseTitle ?? r.contentId}`}
                      confirmLabel="Dismiss"
                      successMessage="Row dismissed"
                      onConfirm={() => resolve(r, "dismiss")}
                      testId={`dismiss-${r.index}-${r.runId}`}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
