import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { CARD_TITLE, ICON, ICON_TILE } from "./Section";

type IconType = React.ComponentType<{ className?: string }>;

/** Icon tile colours. */
export const TINT = {
  green: "bg-brand-50 text-brand-700",
  orange: "bg-gold-50 text-gold-700",
  red: "bg-danger-50 text-danger-700",
  solidOrange: "bg-gold-600 text-[rgb(var(--on-gold))]",
} as const;

/**
 * The one icon + text card of the public pages: a 48px icon tile vertically
 * centred against the text, then title, optional value, optional muted line,
 * and either an arrow (when the whole card links) or an action (e.g. Copy).
 * Cards in a grid row share one height (h-full) with content centred.
 */
export function IconCard({
  icon: Icon,
  tint = "green",
  title,
  value,
  line,
  href,
  action,
  hover,
  className,
  as: Tag = "li",
}: {
  icon: IconType;
  tint?: keyof typeof TINT;
  title: ReactNode;
  /** Prominent value under the title, e.g. a phone number. */
  value?: ReactNode;
  /** Muted supporting line. */
  line?: ReactNode;
  /** The whole card links here (stretched link on the title). */
  href?: string;
  /** Trailing control, e.g. a Copy button. Sits above the stretched link. */
  action?: ReactNode;
  /** Hover / focus ring classes for linked cards. */
  hover?: string;
  className?: string;
  as?: "li" | "div";
}) {
  return (
    <Tag
      className={cn(
        "group relative flex h-full min-h-[5.5rem] items-center gap-4 rounded-xl border border-line bg-surface p-5 shadow-xs",
        href && "transition-[border-color,box-shadow] duration-150 hover:shadow-md motion-reduce:transition-none",
        hover,
        className
      )}
    >
      <span aria-hidden="true" className={cn(ICON_TILE, TINT[tint])}>
        <Icon className={ICON} />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className={CARD_TITLE}>
          {href ? (
            <Link href={href} className="rounded outline-none after:absolute after:inset-0 after:rounded-xl">
              {title}
            </Link>
          ) : (
            title
          )}
        </h3>
        {value && <div className="mt-0.5 text-xl font-semibold leading-snug text-foreground">{value}</div>}
        {line && <p className="mt-1 text-base leading-snug text-muted">{line}</p>}
      </div>
      {action && <div className="relative z-[1] shrink-0">{action}</div>}
      {href && (
        <ArrowRight
          className="h-5 w-5 shrink-0 text-gold-600 transition-transform duration-150 group-focus-within:translate-x-1 group-hover:translate-x-1 motion-reduce:transition-none"
          aria-hidden="true"
        />
      )}
    </Tag>
  );
}
