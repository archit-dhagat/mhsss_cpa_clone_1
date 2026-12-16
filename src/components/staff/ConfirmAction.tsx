"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";

/**
 * POST JSON to a staff API route. Never throws: returns the server's error
 * text so the dialog can show it inline.
 */
export async function postJson(url: string, body?: unknown): Promise<{ ok: true; data: any } | { ok: false; error: string }> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const fallback =
        res.status === 401 ? "Your session has ended. Sign in again." : res.status === 403 ? "You do not have access to this action." : `Request failed (${res.status})`;
      return { ok: false, error: typeof data?.error === "string" ? data.error : fallback };
    }
    return { ok: true, data };
  } catch {
    return { ok: false, error: "Could not reach the server. Check your connection and try again." };
  }
}

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

/**
 * A button that opens a confirmation dialog. `onConfirm` runs the request;
 * on success the dialog closes, a toast shows and the page refreshes; on
 * failure the error stays inside the dialog.
 */
export function ConfirmAction({
  label,
  icon,
  variant = "primary",
  size = "md",
  title,
  description,
  confirmLabel,
  successMessage,
  onConfirm,
  canConfirm = true,
  children,
  className,
  onOpenChange,
  testId,
}: {
  label: string;
  icon?: React.ReactNode;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  title: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  successMessage: string | ((data: any) => string);
  onConfirm: () => Promise<{ ok: true; data: any } | { ok: false; error: string }>;
  /** Disable the confirm button until required fields are filled. */
  canConfirm?: boolean;
  /** Form fields shown in the dialog. */
  children?: React.ReactNode;
  className?: string;
  onOpenChange?: (open: boolean) => void;
  testId?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function change(next: boolean) {
    if (busy) return;
    setOpen(next);
    if (!next) setError(null);
    onOpenChange?.(next);
  }

  async function confirm() {
    setBusy(true);
    setError(null);
    const r = await onConfirm();
    setBusy(false);
    if (!r.ok) {
      setError(r.error);
      return;
    }
    setOpen(false);
    onOpenChange?.(false);
    toast.success(typeof successMessage === "function" ? successMessage(r.data) : successMessage);
    router.refresh();
  }

  return (
    <>
      <Button variant={variant} size={size} onClick={() => change(true)} className={className} data-testid={testId}>
        {icon}
        {label}
      </Button>
      <Dialog open={open} onOpenChange={change}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description && <DialogDescription>{description}</DialogDescription>}
          </DialogHeader>
          {children && <div className="space-y-4">{children}</div>}
          {error && (
            <p
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-md border border-danger-200 bg-danger-50 px-3 py-2.5 text-base text-danger-700"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              {error}
            </p>
          )}
          <DialogFooter>
            <Button variant="secondary" onClick={() => change(false)} disabled={busy}>
              Cancel
            </Button>
            <Button
              variant={variant === "danger" ? "danger" : "primary"}
              onClick={confirm}
              loading={busy}
              disabled={!canConfirm}
              data-testid={testId ? `${testId}-confirm` : undefined}
            >
              {confirmLabel ?? label}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
