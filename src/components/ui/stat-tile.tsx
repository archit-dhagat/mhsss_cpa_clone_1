import * as React from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { InfoTip } from "./InfoTip";

type Tone = "neutral" | "info" | "warn" | "success" | "danger" | "brand";

const ACCENT: Record<Tone, string> = {
  neutral: "bg-ink-300",
  info: "bg-info-500",
  warn: "bg-warning-500",
  success: "bg-success-500",
  danger: "bg-danger-500",
  brand: "bg-brand-500",
};

export function StatTile({
  label,
  value,
  info,
  delta,
  icon,
  tone = "neutral",
  href,
  className,
}: {
  label: string;
  value: React.ReactNode;
  /** Explanation shown from an "i" button beside the label. Not available on linked tiles. */
  info?: React.ReactNode;
  /** Signed change, e.g. `{ value: "+12%", direction: "up", good: true }`. */
  delta?: { value: string; direction: "up" | "down"; good?: boolean };
  icon?: React.ReactNode;
  tone?: Tone;
  href?: string;
  className?: string;
}) {
  const body = (
    <>
      <span aria-hidden="true" className={cn("absolute inset-y-3 left-0 w-[3px] rounded-r-full", ACCENT[tone])} />
      <div className="flex items-start justify-between gap-3">
        <p className="flex items-center gap-1 text-[0.9375rem] font-medium text-muted">
          {label}
          {info && !href && <InfoTip label={`About: ${label}`}>{info}</InfoTip>}
        </p>
        {icon && (
          <span aria-hidden="true" className="text-ink-400 [&>svg]:h-4 [&>svg]:w-4">
            {icon}
          </span>
        )}
      </div>
      <p className="tabular mt-2 text-[2rem] font-semibold leading-none tracking-tight text-foreground">{value}</p>
      {delta && (
        <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
          {delta && (
            <span
              className={cn(
                "inline-flex items-center gap-0.5 font-medium",
                delta.good === undefined ? "text-muted" : delta.good ? "text-success-700" : "text-danger-700"
              )}
            >
              {delta.direction === "up" ? (
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {delta.value}
            </span>
          )}
        </div>
      )}
    </>
  );

  const base = "card relative block overflow-hidden px-5 py-4";
  if (href) {
    return (
      <Link
        href={href}
        className={cn(
          base,
          "transition-[border-color,box-shadow,transform] duration-200 ease-out hover:-translate-y-0.5 hover:border-line-strong hover:shadow-md",
          className
        )}
      >
        {body}
      </Link>
    );
  }
  return <div className={cn(base, className)}>{body}</div>;
}
