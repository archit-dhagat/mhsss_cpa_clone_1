"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Archive, Building2, Check, MapPin } from "lucide-react";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { EmptyState } from "@/components/ui/empty-state";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { ReferralStatus } from "@/lib/referrals";

interface Centre {
  id: string;
  name: string;
  city: string;
  type: string;
  capacity: number;
}

export function ReferralActions({
  referralId,
  status,
  careLabel,
  centres,
}: {
  referralId: string;
  status: ReferralStatus;
  careLabel: string;
  centres: Centre[];
}) {
  const router = useRouter();
  const [chosen, setChosen] = useState<string | null>(null);
  const [mode, setMode] = useState<null | "place" | "close">(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const centre = centres.find((c) => c.id === chosen);

  async function send(body: unknown, ok: string) {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/referrals/${referralId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res || !res.ok) return setError(data.error ?? "Something went wrong. Try again.");
    toast.success(ok);
    setMode(null);
    router.refresh();
  }

  if (status === "CLOSED") {
    return (
      <section className="card p-5">
        <h2 className="text-lg font-semibold">Next step</h2>
        <p className="mt-2 text-base text-muted">No further action</p>
      </section>
    );
  }

  return (
    <section className="card border-l-4 border-l-primary p-5" aria-labelledby="ref-next">
      <h2 id="ref-next" className="text-lg font-semibold">{status === "OPEN" ? "Choose a centre" : "Next step"}</h2>
      {status === "OPEN" && (
        <>
          {centres.length === 0 ? (
            <EmptyState className="mt-3 py-8" icon={<Building2 />} title={`No licensed ${careLabel} centre in this region`} />
          ) : (
            <fieldset className="mt-3">
              <legend className="sr-only">Licensed centres</legend>
              <ul className="space-y-2">
                {centres.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      aria-pressed={chosen === c.id}
                      onClick={() => setChosen(c.id)}
                      className={cn(
                        "flex min-h-[3.5rem] w-full items-start gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors",
                        chosen === c.id ? "border-primary bg-brand-50 ring-1 ring-primary" : "border-line-strong bg-surface hover:border-ink-400"
                      )}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block text-base font-semibold text-foreground">{c.name}</span>
                        <span className="flex items-center gap-1 text-sm text-muted">
                          <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                          {c.city} · {c.type}
                        </span>
                      </span>
                      {chosen === c.id && <Check className="mt-1 h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />}
                    </button>
                  </li>
                ))}
              </ul>
            </fieldset>
          )}
          {centres.length > 0 && (
            <Button size="lg" className="mt-4 w-full" disabled={!chosen} onClick={() => { setError(null); setMode("place"); }}>
              <Check aria-hidden="true" />
              Place child
            </Button>
          )}
        </>
      )}
      <Button variant={status === "OPEN" ? "ghost" : "secondary"} className="mt-3 w-full" onClick={() => { setError(null); setNote(""); setMode("close"); }}>
        <Archive aria-hidden="true" />
        Close referral
      </Button>

      <Dialog open={mode === "place"} onOpenChange={(o) => !o && setMode(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Place child</DialogTitle>
            <DialogDescription>{centre ? `Place the child at ${centre.name}?` : ""}</DialogDescription>
          </DialogHeader>
          {error && <ErrorLine error={error} />}
          <DialogFooter>
            <Button variant="secondary" onClick={() => setMode(null)}>Cancel</Button>
            <Button loading={busy} onClick={() => send({ action: "place", facilityId: chosen }, "Child placed")}>
              <Check aria-hidden="true" />
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={mode === "close"} onOpenChange={(o) => !o && setMode(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Close referral</DialogTitle>
          </DialogHeader>
          <Field label="Reason" htmlFor="ref-close" required error={error ?? undefined}>
            <Textarea id="ref-close" rows={3} value={note} onChange={(e) => setNote(e.target.value)} aria-invalid={!!error || undefined} />
          </Field>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setMode(null)}>Cancel</Button>
            <Button
              variant="danger"
              loading={busy}
              onClick={() => (note.trim() ? send({ action: "close", note }, "Referral closed") : setError("Give a reason"))}
            >
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function ErrorLine({ error }: { error: string }) {
  return (
    <p role="alert" className="flex items-start gap-2 rounded-md border border-danger-200 bg-danger-50 px-3 py-2 text-base text-danger-700">
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      {error}
    </p>
  );
}
