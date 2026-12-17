"use client";

import * as React from "react";
import { History, RotateCcw, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { fmtDateTime } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { DraftStatus } from "./useWizardDraft";

/** In-app confirmation before a draft is deleted (never window.confirm). */
export function DeleteDraftDialog({
  open,
  onOpenChange,
  onConfirm,
  title = "Start again?",
  confirmLabel = "Delete draft and start again",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => Promise<void> | void;
  title?: string;
  confirmLabel?: string;
}) {
  const [busy, setBusy] = React.useState(false);
  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>Your saved answers will be deleted. This cannot be undone.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={busy}>
            Keep my draft
          </Button>
          <Button
            variant="danger"
            loading={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onConfirm();
              } finally {
                setBusy(false);
                onOpenChange(false);
              }
            }}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Slim banner shown when the wizard opened on a saved draft. */
export function DraftRestoredBanner({ from, onStartAgain }: { from: string; onStartAgain: () => Promise<void> | void }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="flex flex-col gap-2 border-b border-info-200 bg-info-50 px-5 py-3 text-base text-info-700 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <p className="flex items-center gap-2">
        <History className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span>You&rsquo;re continuing a saved draft from {fmtDateTime(from)}</span>
      </p>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)} className="self-start text-brand-700 sm:self-auto">
        <RotateCcw aria-hidden="true" />
        Start again
      </Button>
      <DeleteDraftDialog open={open} onOpenChange={setOpen} onConfirm={onStartAgain} />
    </div>
  );
}

function savedLabel(at: Date, now: number): string {
  const mins = Math.floor((now - at.getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  return fmtDateTime(at);
}

/** "Save draft" button with its status text. */
export function SaveDraftButton({
  onSave,
  status,
  savedAt,
  disabled,
  size,
  className,
}: {
  onSave: () => void;
  size?: "md" | "lg";
  status: DraftStatus;
  savedAt: Date | null;
  disabled?: boolean;
  className?: string;
}) {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    if (!savedAt) return;
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(t);
  }, [savedAt]);

  return (
    <span className={cn("flex flex-col items-stretch gap-1 sm:flex-row sm:items-center sm:gap-3", className)}>
      <span role="status" aria-live="polite" className="order-2 text-center text-sm text-muted sm:order-1 sm:text-right">
        {status === "saved" && savedAt && `Draft saved · ${savedLabel(savedAt, now)}`}
        {status === "error" && <span className="text-danger-700">Could not save the draft. Try again.</span>}
      </span>
      <Button
        variant="secondary"
        size={size}
        onClick={onSave}
        loading={status === "saving"}
        disabled={disabled || status === "saving"}
        className="order-1 w-full sm:order-2 sm:w-auto"
      >
        <Save aria-hidden="true" />
        Save draft
      </Button>
    </span>
  );
}
