"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, Check, Gavel, Home, Landmark, Save, XCircle, Archive, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { Field, RequiredLegend, RequiredMark } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CASE_CATEGORIES, type AdoptionStatus, type NextAction } from "@/lib/adoption-statuses";
import { needsClearanceAck, type ClearanceFlag } from "@/lib/adoption-clearance";
import { Checkbox } from "@/components/ui/checkbox";

type Mode = null | "confirm" | "homeStudy" | "board" | "court" | "reject" | "close";

const today = () => new Date().toISOString().slice(0, 10);

export function CaseActions({
  caseId,
  next,
  canReject,
  canClose,
  caseCategory,
  closed,
  clearance = [],
}: {
  caseId: string;
  type: string;
  status: AdoptionStatus;
  next: NextAction;
  canReject: boolean;
  canClose: boolean;
  caseCategory: string;
  closed: boolean;
  clearance?: ClearanceFlag[];
}) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState("");
  // home study
  const [visitDate, setVisitDate] = useState(today());
  const [recommendation, setRecommendation] = useState<"RECOMMEND" | "NOT_RECOMMEND">("RECOMMEND");
  const [summary, setSummary] = useState("");
  // board
  const [decision, setDecision] = useState<"APPROVE" | "DEFER" | "REJECT">("APPROVE");
  const [meetingDate, setMeetingDate] = useState(today());
  // court
  const [court, setCourt] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [orderDate, setOrderDate] = useState(today());
  // category
  const [category, setCategory] = useState(caseCategory);
  // police clearance acknowledgement (warn, not block)
  const [reviewed, setReviewed] = useState(false);
  const confirmGated = next.kind === "transition" && needsClearanceAck(next.to) && clearance.length > 0;
  const boardGated = decision === "APPROVE" && clearance.length > 0;

  function open(m: Mode) {
    setError(null);
    setNote("");
    setReviewed(false);
    setMode(m);
  }

  async function post(path: string, body: unknown, success: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/adoption/applications/${caseId}/${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Try again.");
        return false;
      }
      toast.success(success);
      setMode(null);
      router.refresh();
      return true;
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  const icon =
    next.kind === "homeStudy" ? <Home aria-hidden="true" /> :
    next.kind === "board" ? <Landmark aria-hidden="true" /> :
    next.kind === "court" ? <Gavel aria-hidden="true" /> :
    <ArrowRight aria-hidden="true" />;

  return (
    <div className="space-y-4 lg:sticky lg:top-24">
      <section className="card border-l-4 border-l-primary p-5" aria-labelledby="next-step">
        <h2 id="next-step" className="text-lg font-semibold text-foreground">Next step</h2>
        {next.kind === "none" ? (
          <p className="mt-2 text-base text-muted">{next.label}</p>
        ) : (
          <Button
            size="lg"
            className="mt-3 w-full"
            onClick={() => open(next.kind === "transition" ? "confirm" : next.kind)}
          >
            {icon}
            {next.label}
          </Button>
        )}
        {(canReject || canClose) && (
          <div className="mt-3 flex flex-col gap-2">
            {canReject && (
              <Button variant="secondary" className="w-full text-danger-700" onClick={() => open("reject")}>
                <XCircle aria-hidden="true" />
                Not approved
              </Button>
            )}
            {canClose && (
              <Button variant="ghost" className="w-full" onClick={() => open("close")}>
                <Archive aria-hidden="true" />
                Close case
              </Button>
            )}
          </div>
        )}
      </section>

      {!closed && (
        <section className="card p-5" aria-labelledby="category-h">
          <h2 id="category-h" className="mb-3 text-lg font-semibold text-foreground">Case category</h2>
          <label htmlFor="case-cat" className="sr-only">Case category</label>
          <select id="case-cat" className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
            {CASE_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
          <Button
            variant="secondary"
            className="mt-3 w-full"
            disabled={category === caseCategory || busy}
            onClick={() => post("category", { caseCategory: category }, "Case category saved")}
          >
            <Save aria-hidden="true" />
            Save category
          </Button>
        </section>
      )}

      {/* Confirm a simple transition */}
      <Dialog open={mode === "confirm"} onOpenChange={(o) => !o && setMode(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{next.label}</DialogTitle>
            {next.kind === "transition" && <DialogDescription>{next.confirm}</DialogDescription>}
          </DialogHeader>
          {confirmGated && <ClearanceAck flags={clearance} checked={reviewed} onChange={setReviewed} id="t-ack" />}
          <Field label="Note" htmlFor="t-note" optional>
            <Textarea id="t-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <InlineError error={error} />
          <DialogFooter>
            <Button variant="secondary" onClick={() => setMode(null)}>Cancel</Button>
            <Button
              loading={busy}
              disabled={confirmGated && !reviewed}
              onClick={() =>
                next.kind === "transition" &&
                post(
                  "transition",
                  { toStatus: next.to, note: note || undefined, ...(confirmGated ? { clearanceReviewed: reviewed } : {}) },
                  `${next.label}: done`
                )
              }
            >
              <Check aria-hidden="true" />
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject / close with a reason */}
      <Dialog open={mode === "reject" || mode === "close"} onOpenChange={(o) => !o && setMode(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{mode === "reject" ? "Not approved" : "Close case"}</DialogTitle>
            <DialogDescription>
              {mode === "reject" ? "The applicant will see that the application was not approved." : "The case will be closed."}
            </DialogDescription>
          </DialogHeader>
          <Field label="Reason" htmlFor="r-note" required error={error && !note.trim() ? error : undefined}>
            <Textarea id="r-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} aria-invalid={!!error && !note.trim()} />
          </Field>
          {error && note.trim() && <InlineError error={error} />}
          <DialogFooter>
            <Button variant="secondary" onClick={() => setMode(null)}>Cancel</Button>
            <Button
              variant="danger"
              loading={busy}
              onClick={() => {
                if (!note.trim()) return setError("Give a reason");
                post("transition", { toStatus: mode === "reject" ? "REJECTED" : "CLOSED", note }, mode === "reject" ? "Marked not approved" : "Case closed");
              }}
            >
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Home study */}
      <Dialog open={mode === "homeStudy"} onOpenChange={(o) => !o && setMode(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record home study</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <RequiredLegend />
            <Field label="Visit date" htmlFor="hs-date" required>
              <Input id="hs-date" type="date" max={today()} value={visitDate} onChange={(e) => setVisitDate(e.target.value)} />
            </Field>
            <fieldset>
              <legend className="mb-1.5 text-base font-medium text-foreground">Recommendation<RequiredMark /></legend>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Choice selected={recommendation === "RECOMMEND"} onClick={() => setRecommendation("RECOMMEND")} label="Recommend" />
                <Choice selected={recommendation === "NOT_RECOMMEND"} onClick={() => setRecommendation("NOT_RECOMMEND")} label="Do not recommend" />
              </div>
            </fieldset>
            <Field label="Summary" htmlFor="hs-sum" required error={error && !summary.trim() ? error : undefined}>
              <Textarea id="hs-sum" rows={5} value={summary} onChange={(e) => setSummary(e.target.value)} aria-invalid={!!error && !summary.trim()} />
            </Field>
            {error && summary.trim() && <InlineError error={error} />}
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setMode(null)}>Cancel</Button>
            <Button
              loading={busy}
              onClick={() => {
                if (!summary.trim()) return setError("Write a short summary");
                post("home-study", { visitDate, recommendation, summary }, "Home study recorded");
              }}
            >
              <Save aria-hidden="true" />
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Board decision */}
      <Dialog open={mode === "board"} onOpenChange={(o) => !o && setMode(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Board decision</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <RequiredLegend />
            <fieldset>
              <legend className="mb-1.5 text-base font-medium text-foreground">Decision<RequiredMark /></legend>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <Choice selected={decision === "APPROVE"} onClick={() => setDecision("APPROVE")} label="Approve" />
                <Choice selected={decision === "DEFER"} onClick={() => setDecision("DEFER")} label="Defer" />
                <Choice selected={decision === "REJECT"} onClick={() => setDecision("REJECT")} label="Reject" />
              </div>
            </fieldset>
            <Field label="Meeting date" htmlFor="b-date" required>
              <Input id="b-date" type="date" max={today()} value={meetingDate} onChange={(e) => setMeetingDate(e.target.value)} />
            </Field>
            <Field
              label="Reason"
              htmlFor="b-reason"
              optional={decision === "APPROVE"}
              required={decision !== "APPROVE"}
              error={error && decision !== "APPROVE" && !note.trim() ? error : undefined}
            >
              <Textarea id="b-reason" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
            {boardGated && <ClearanceAck flags={clearance} checked={reviewed} onChange={setReviewed} id="b-ack" />}
            {error && (decision === "APPROVE" || note.trim()) && <InlineError error={error} />}
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setMode(null)}>Cancel</Button>
            <Button
              variant={decision === "REJECT" ? "danger" : "primary"}
              loading={busy}
              disabled={boardGated && !reviewed}
              onClick={() => {
                if (decision !== "APPROVE" && !note.trim()) return setError("Give the Board's reason");
                post(
                  "board-decision",
                  { decision, meetingDate, reason: note || undefined, ...(boardGated ? { clearanceReviewed: reviewed } : {}) },
                  "Board decision recorded"
                );
              }}
            >
              <Check aria-hidden="true" />
              Save decision
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Court order */}
      <Dialog open={mode === "court"} onOpenChange={(o) => !o && setMode(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record court order</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <RequiredLegend />
            <Field label="Court" htmlFor="c-court" required error={error && !court.trim() ? error : undefined}>
              <Input id="c-court" value={court} placeholder="High Court" onChange={(e) => setCourt(e.target.value)} />
            </Field>
            <Field label="Order number" htmlFor="c-num" required error={error && court.trim() && !orderNumber.trim() ? error : undefined}>
              <Input id="c-num" value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} />
            </Field>
            <Field label="Order date" htmlFor="c-date" required>
              <Input id="c-date" type="date" max={today()} value={orderDate} onChange={(e) => setOrderDate(e.target.value)} />
            </Field>
            {error && court.trim() && orderNumber.trim() && <InlineError error={error} />}
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setMode(null)}>Cancel</Button>
            <Button
              loading={busy}
              onClick={() => {
                if (!court.trim()) return setError("Enter the court");
                if (!orderNumber.trim()) return setError("Enter the order number");
                post("court-order", { court, orderNumber, orderDate }, "Court order recorded");
              }}
            >
              <Gavel aria-hidden="true" />
              Save order
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Choice({ selected, onClick, label }: { selected: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "flex min-h-[3rem] items-center justify-center gap-2 rounded-lg border px-3 text-base font-semibold transition-colors",
        selected ? "border-primary bg-brand-50 text-foreground ring-1 ring-primary" : "border-line-strong bg-surface text-foreground hover:border-ink-400"
      )}
    >
      {selected && <Check className="h-5 w-5 text-brand-700" aria-hidden="true" />}
      {label}
    </button>
  );
}

function ClearanceAck({
  flags,
  checked,
  onChange,
  id,
}: {
  flags: ClearanceFlag[];
  checked: boolean;
  onChange: (v: boolean) => void;
  id: string;
}) {
  return (
    <div className="rounded-md border border-danger-200 bg-danger-50 px-4 py-3">
      <p className="flex items-start gap-2 text-base font-semibold text-danger-700">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        Police clearance not cleared
      </p>
      <ul className="mt-1 list-disc pl-9 text-base text-foreground">
        {flags.map((f) => (
          <li key={f.checkId}>
            {f.name}: {f.label}
          </li>
        ))}
      </ul>
      <div className="mt-3 flex items-center gap-3">
        <Checkbox id={id} checked={checked} onCheckedChange={(v) => onChange(v === true)} />
        <label htmlFor={id} className="text-base font-medium text-foreground">
          I have reviewed the clearance
        </label>
      </div>
    </div>
  );
}

function InlineError({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <p role="alert" className="mt-3 flex items-start gap-2 rounded-md border border-danger-200 bg-danger-50 px-3 py-2 text-base text-danger-700">
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      {error}
    </p>
  );
}
