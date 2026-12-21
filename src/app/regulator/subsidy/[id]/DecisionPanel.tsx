"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CircleCheck, CircleX, Eye, TriangleAlert, Ban } from "lucide-react";
import { fmtMoney } from "@/lib/format";
import { canTransition, type SubsidyAction, type SubsidyStatus } from "@/lib/subsidy";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function DecisionPanel({
  caseId,
  status,
  rawStatus,
  childCount,
  perChild,
  months,
  allChecksPass,
}: {
  caseId: string;
  status: SubsidyStatus;
  rawStatus: string;
  childCount: number;
  perChild: number;
  months: number;
  allChecksPass: boolean;
}) {
  const router = useRouter();
  const [mode, setMode] = React.useState<"idle" | "decline" | "end">("idle");
  const [reason, setReason] = React.useState("");
  const [busy, setBusy] = React.useState<SubsidyAction | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  // Effective status can be ENDED while the stored status is still APPROVED (period passed).
  const can = (to: SubsidyStatus) => canTransition(rawStatus, to);
  const canDecide = can("APPROVED") && status !== "ENDED";
  const canEnd = can("ENDED") && status === "APPROVED";
  if (!canDecide && !can("UNDER_REVIEW") && !canEnd) return null;

  async function act(action: SubsidyAction) {
    if ((action === "DECLINE") && reason.trim().length < 3) {
      setError("Give a reason.");
      return;
    }
    setBusy(action);
    setError(null);
    try {
      const res = await fetch(`/api/caps/applications/${caseId}/decide`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reason: reason.trim() || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      setMode("idle");
      setReason("");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card className="border-brand-200">
      <CardContent className="space-y-4">
        <h2 className="text-lg font-semibold">Decision</h2>

        {canDecide && (
          <p className="tabular text-base text-ink-700">
            Approve: <span className="font-semibold text-foreground">{fmtMoney(perChild * childCount)}</span> ({fmtMoney(perChild)} × {childCount}) · {months} months
          </p>
        )}

        {canDecide && !allChecksPass && (
          <p className="flex items-start gap-2 rounded-md border border-warning-200 bg-warning-50 p-3 text-base text-warning-700">
            <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            Some checks are not met
          </p>
        )}

        {(mode === "decline" || mode === "end") && (
          <Field label={mode === "decline" ? "Reason for declining" : "Reason"} htmlFor="reason" optional={mode === "end"} required={mode === "decline"}>
            <Textarea id="reason" rows={3} value={reason} onChange={(e) => { setReason(e.target.value); setError(null); }} maxLength={1000} />
          </Field>
        )}

        {error && (
          <p role="alert" className="font-medium text-danger-700">
            {error}
          </p>
        )}

        <div className="grid grid-cols-1 gap-3">
          {mode === "idle" && canDecide && (
            <>
              <Button size="lg" onClick={() => act("APPROVE")} loading={busy === "APPROVE"} disabled={!!busy}>
                <CircleCheck aria-hidden="true" /> Approve
              </Button>
              <Button variant="secondary" size="lg" onClick={() => setMode("decline")} disabled={!!busy}>
                <CircleX aria-hidden="true" /> Decline
              </Button>
              {can("UNDER_REVIEW") && (
                <Button variant="ghost" size="lg" onClick={() => act("START_REVIEW")} loading={busy === "START_REVIEW"} disabled={!!busy}>
                  <Eye aria-hidden="true" /> Mark under review
                </Button>
              )}
            </>
          )}
          {mode === "decline" && (
            <>
              <Button variant="danger" size="lg" onClick={() => act("DECLINE")} loading={busy === "DECLINE"} disabled={!!busy}>
                <CircleX aria-hidden="true" /> Confirm decline
              </Button>
              <Button variant="ghost" size="lg" onClick={() => { setMode("idle"); setError(null); }} disabled={!!busy}>
                Cancel
              </Button>
            </>
          )}
          {mode === "idle" && canEnd && (
            <Button variant="secondary" size="lg" onClick={() => setMode("end")}>
              <Ban aria-hidden="true" /> End subsidy
            </Button>
          )}
          {mode === "end" && (
            <>
              <Button variant="danger" size="lg" onClick={() => act("END")} loading={busy === "END"} disabled={!!busy}>
                <Ban aria-hidden="true" /> Confirm end
              </Button>
              <Button variant="ghost" size="lg" onClick={() => { setMode("idle"); setError(null); }} disabled={!!busy}>
                Cancel
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
