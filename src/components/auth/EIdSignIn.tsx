import { IdCard } from "lucide-react";

/**
 * Placeholder for government digital ID sign-in. Deliberately inert: a
 * plain type="button" outside any form, with no handler or link, so it
 * cannot submit or navigate. aria-disabled (not disabled) keeps it
 * readable by screen readers without trapping focus.
 */
export function EIdSignIn({
  dividerLabel = "or",
  label = "Sign in with MyGuyana e-ID",
  className = "mt-6",
}: {
  dividerLabel?: string;
  label?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <button
        type="button"
        aria-disabled="true"
        tabIndex={-1}
        className="flex min-h-[3rem] w-full cursor-not-allowed items-center justify-center gap-2.5 rounded-md border border-line bg-surface px-4 text-base font-semibold text-ink-700 opacity-80"
      >
        <IdCard className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
        <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-800">Coming soon</span>
      </button>
      <div className="mt-5 flex items-center gap-3 text-sm text-muted" role="separator" aria-label={dividerLabel}>
        <span className="h-px flex-1 bg-line" aria-hidden="true" />
        <span aria-hidden="true">{dividerLabel}</span>
        <span className="h-px flex-1 bg-line" aria-hidden="true" />
      </div>
    </div>
  );
}
