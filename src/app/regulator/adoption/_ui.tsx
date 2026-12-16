import Link from "next/link";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/badge";
import {
  ADOPTION_STATUS_LABEL,
  ADOPTION_STATUS_TONE,
  TYPE_LABEL,
  isAdoptionStatus,
  type AdoptionType,
} from "@/lib/adoption-statuses";

export function CaseStatusBadge({ status }: { status: string }) {
  if (!isAdoptionStatus(status)) return <Badge>{status}</Badge>;
  return (
    <Badge tone={ADOPTION_STATUS_TONE[status]} dot>
      {ADOPTION_STATUS_LABEL[status]}
    </Badge>
  );
}

export function CaseTypeBadge({ type }: { type: string }) {
  return <Badge tone={type === "FOSTER" ? "gold" : "brand"}>{TYPE_LABEL[type as AdoptionType] ?? type}</Badge>;
}

/** Link-style filter chip, 48px tall. */
export function FilterChip({ label, href, active, count }: { label: string; href: string; active: boolean; count?: number }) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={cn(
        "inline-flex min-h-[3rem] items-center gap-2 rounded-full border px-4 text-base font-medium transition-colors",
        active ? "border-primary bg-primary text-primary-fg" : "border-line-strong bg-surface text-foreground hover:bg-ink-50"
      )}
    >
      {label}
      {count !== undefined && (
        <span className={cn("tabular rounded-full px-2 text-sm", active ? "bg-primary-fg/20" : "bg-ink-100 text-muted")}>{count}</span>
      )}
    </Link>
  );
}

/** Definition list in two columns on wide screens. */
export function Facts({ rows, className }: { rows: [string, React.ReactNode][]; className?: string }) {
  return (
    <dl className={cn("divide-y divide-line", className)}>
      {rows.map(([k, v]) => (
        <div key={k} className="grid grid-cols-1 gap-0.5 py-2.5 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)] sm:gap-4">
          <dt className="text-base text-muted">{k}</dt>
          <dd className="break-words text-base font-medium text-foreground">{v || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
