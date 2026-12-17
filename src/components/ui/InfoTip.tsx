"use client";

import * as React from "react";
import * as Popover from "@radix-ui/react-popover";
import { Info } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * The "i" button. Extra explanation lives here instead of as helper text on
 * the page, so screens stay short.
 *
 * Opens on click or tap (never on hover alone), closes with Esc or a click
 * outside, and reports its state with aria-expanded.
 */
export function InfoTip({
  label,
  children,
  tone = "default",
  side = "bottom",
  align = "start",
  className,
}: {
  /** What the information is about, e.g. "About the password". Read by screen readers. */
  label: string;
  children: React.ReactNode;
  /** `inverse` when the button sits on the green masthead or hero. */
  tone?: "default" | "inverse";
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  className?: string;
}) {
  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label={label}
        className={cn(
          "tap-target inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full align-middle transition-colors",
          tone === "inverse"
            ? "text-paper/80 hover:bg-paper/15 hover:text-paper focus-visible:outline-paper data-[state=open]:bg-paper/15 data-[state=open]:text-paper"
            : "text-brand-700 hover:bg-brand-50 data-[state=open]:bg-brand-50",
          className
        )}
      >
        <Info className="h-5 w-5" aria-hidden="true" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          side={side}
          align={align}
          sideOffset={6}
          collisionPadding={12}
          className="z-50 w-[min(20rem,calc(100vw-1.5rem))] rounded-lg border border-line bg-raised p-4 text-[0.9375rem] leading-relaxed text-foreground shadow-overlay outline-none data-[state=open]:animate-pop-in data-[state=closed]:animate-pop-out"
        >
          {children}
          <Popover.Arrow className="fill-[rgb(var(--raised))]" width={14} height={7} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/**
 * A label followed by its "i". The last word and the icon stay on one line, so
 * when the label wraps the icon follows the text instead of floating apart.
 */
export function TipLabel({ text, tip, after }: { text: string; tip: React.ReactNode; after?: React.ReactNode }) {
  const i = text.lastIndexOf(" ");
  return (
    <>
      {text.slice(0, i + 1)}
      <span className="whitespace-nowrap">
        {text.slice(i + 1)}
        {after}
        {tip}
      </span>
    </>
  );
}

/** The "i" button beside a document name: lists the documents accepted for it. */
export function AcceptedTip({ name, accepted, className }: { name: string; accepted: string; className?: string }) {
  return (
    <InfoTip label={`Accepted documents: ${name}`} className={className}>
      Accepted: {accepted.replace(/\.$/, "")}.
    </InfoTip>
  );
}
