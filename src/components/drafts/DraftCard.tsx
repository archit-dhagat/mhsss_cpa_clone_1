"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, FilePen, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fmtDateTime } from "@/lib/format";
import type { DraftSummary } from "@/lib/drafts";
import { DeleteDraftDialog } from "./DraftControls";

/** Compact "Continue your draft" card for a dashboard. */
export function DraftCard({ draft }: { draft: DraftSummary }) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const headingId = `draft-${draft.kind.toLowerCase()}-heading`;

  async function remove() {
    setError(null);
    try {
      const res = await fetch(`/api/drafts/${draft.kind.toLowerCase()}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      router.refresh();
    } catch {
      setError("Could not delete the draft. Try again.");
    }
  }

  return (
    <section
      aria-labelledby={headingId}
      className="card flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
    >
      <div className="flex min-w-0 items-start gap-3">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700"
        >
          <FilePen className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h2 id={headingId} className="text-lg font-semibold text-foreground">
            Continue your draft
          </h2>
          <p className="text-base text-muted">
            {draft.label} · Step {draft.step + 1} of {draft.steps} · Saved {fmtDateTime(draft.updatedAt)}
          </p>
          {error && (
            <p role="alert" className="mt-1 text-sm font-medium text-danger-700">
              {error}
            </p>
          )}
        </div>
      </div>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
        <Button variant="ghost" onClick={() => setOpen(true)} className="text-brand-700">
          <Trash2 aria-hidden="true" />
          Delete draft
        </Button>
        <Button asChild>
          <Link href={draft.href}>
            Continue <ArrowRight aria-hidden="true" />
            <span className="sr-only">: {draft.label}</span>
          </Link>
        </Button>
      </div>
      <DeleteDraftDialog
        open={open}
        onOpenChange={setOpen}
        onConfirm={remove}
        title="Delete this draft?"
        confirmLabel="Delete draft"
      />
    </section>
  );
}
