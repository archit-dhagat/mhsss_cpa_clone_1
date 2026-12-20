import { ExternalLink } from "lucide-react";
import { cn } from "@/lib/cn";
import { safeHttpUrl } from "./data";

/** "62%" with a thin bar; "—" when nothing applies. Server-safe. */
export function PercentBar({ value, className }: { value: number | null; className?: string }) {
  if (value === null) return <span className="text-muted">—</span>;
  const v = Math.max(0, Math.min(100, value));
  return (
    <span className={cn("inline-flex min-w-[6.25rem] items-center gap-2", className)}>
      <span
        className="h-1.5 w-12 overflow-hidden rounded-full bg-ink-100"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={v}
        aria-label={`${v}% complete`}
      >
        <span className={cn("block h-full rounded-full", v === 100 ? "bg-success-500" : "bg-brand-500")} style={{ width: `${v}%` }} />
      </span>
      <span className="tabular text-base">{v}%</span>
    </span>
  );
}

/** Link to a coursera.org/verify certificate, opened in a new tab; plain text when the URL is not http(s). */
export function CertificateLink({ url }: { url: string | null }) {
  const safe = safeHttpUrl(url);
  if (!safe) return <span className="text-muted">{url ? "Invalid link" : "—"}</span>;
  return (
    <a
      href={safe}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-[2.5rem] items-center gap-1 font-medium text-brand-700 hover:underline"
    >
      View certificate <ExternalLink className="h-4 w-4" aria-hidden="true" />
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}
