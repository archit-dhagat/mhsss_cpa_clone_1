import { CircleDashed } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Shown where the CPA has not yet supplied official content (contacts,
 * mandate, press releases). The portal never fills these gaps itself.
 * Use one per block, not one per field.
 */
export function ToBeConfirmed({ className, label = "To be confirmed by the CPA" }: { className?: string; label?: string }) {
  return (
    <p
      className={cn(
        "flex min-h-[3rem] items-center gap-3 rounded-lg border border-dashed border-line-strong px-4 py-3 text-base text-muted",
        className
      )}
    >
      <CircleDashed className="h-5 w-5 shrink-0" aria-hidden="true" />
      {label}
    </p>
  );
}
