import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

export const badgeVariants = cva("badge", {
  variants: {
    tone: {
      neutral: "bg-ink-100 text-ink-700 ring-ink-200",
      info: "bg-info-50 text-info-700 ring-info-200",
      warn: "bg-warning-50 text-warning-700 ring-warning-200",
      success: "bg-success-50 text-success-700 ring-success-200",
      danger: "bg-danger-50 text-danger-700 ring-danger-200",
      brand: "bg-brand-50 text-brand-700 ring-brand-200",
      gold: "bg-gold-50 text-gold-700 ring-gold-200",
    },
    size: {
      sm: "px-1.5 py-0 text-2xs",
      md: "",
    },
  },
  defaultVariants: { tone: "neutral", size: "md" },
});

export type BadgeTone = NonNullable<VariantProps<typeof badgeVariants>["tone"]>;

const DOT: Record<BadgeTone, string> = {
  neutral: "bg-ink-400",
  info: "bg-info-500",
  warn: "bg-warning-500",
  success: "bg-success-500",
  danger: "bg-danger-500",
  brand: "bg-brand-500",
  gold: "bg-gold-500",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {
  /** Leading status dot. Status is never conveyed by colour alone: the label carries it. */
  dot?: boolean;
}

export function Badge({ className, tone, size, dot, children, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ tone, size }), className)} {...props}>
      {dot && <span aria-hidden="true" className={cn("h-1.5 w-1.5 rounded-full", DOT[tone ?? "neutral"])} />}
      {children}
    </span>
  );
}
