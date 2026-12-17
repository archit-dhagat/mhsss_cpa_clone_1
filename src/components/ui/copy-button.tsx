"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Copies `value` to the clipboard and shows "Copied" for two seconds. When
 * the clipboard is unavailable it says so instead of failing silently.
 */
export function CopyButton({ value, label = "Copy", className }: { value: string; label?: string; className?: string }) {
  const [state, setState] = React.useState<"idle" | "copied" | "failed">("idle");

  React.useEffect(() => {
    if (state === "idle") return;
    const t = window.setTimeout(() => setState("idle"), 2000);
    return () => window.clearTimeout(t);
  }, [state]);

  async function copy() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error("unavailable");
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("failed");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={copy}
        aria-label={`${label} ${value}`}
        className={cn(
          "inline-flex min-h-[2.75rem] min-w-[2.75rem] shrink-0 items-center justify-center gap-1.5 rounded-md border border-line bg-surface px-3 text-base font-medium text-foreground transition-colors hover:bg-ink-100",
          className
        )}
      >
        {state === "copied" ? (
          <Check className="h-4 w-4 text-brand-700" aria-hidden="true" />
        ) : (
          <Copy className="h-4 w-4" aria-hidden="true" />
        )}
        {state === "copied" ? "Copied" : state === "failed" ? "Copy failed" : label}
      </button>
      <span className="sr-only" aria-live="polite">
        {state === "copied" ? `${value} copied` : state === "failed" ? "Could not copy. Select the text to copy it." : ""}
      </span>
    </>
  );
}
