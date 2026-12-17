import { cn } from "@/lib/cn";

/**
 * The one loading animation: the CPA logo beats gently while a green ring
 * ripples out from it. Both loops start and end on the same frame, so the
 * motion is continuous. Used by every loading.tsx and the sign-out overlay.
 * Reduced motion is handled globally in globals.css (the logo stays still).
 */
export function PageLoader({ label = "Loading…", className }: { label?: string; className?: string }) {
  return (
    <div role="status" aria-live="polite" className={cn("flex flex-col items-center justify-center gap-8", className)}>
      <div className="relative h-[7.5rem] w-40">
        <span
          aria-hidden="true"
          className="absolute -inset-1.5 animate-ripple rounded-[50%] border-2 border-brand-700 motion-reduce:hidden"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/logo.png"
          alt=""
          width={160}
          height={120}
          className="relative h-[7.5rem] w-40 animate-heartbeat object-contain mix-blend-multiply dark:rounded-2xl dark:bg-paper dark:p-2 dark:mix-blend-normal"
        />
      </div>
      <p className="text-base font-medium text-muted">{label}</p>
    </div>
  );
}
