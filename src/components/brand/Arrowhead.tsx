import { useId } from "react";
import { cn } from "@/lib/cn";

/**
 * Abstract line-work nodding to the Golden Arrowhead, for deep-green fields
 * (landing hero, sign-in panel). Decorative only; it is not the flag and not
 * a logo.
 */
export function Arrowhead({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1200 600"
      preserveAspectRatio="xMinYMid slice"
      className={cn("pointer-events-none absolute inset-0 h-full w-full", className)}
    >
      <defs>
        <radialGradient id={id} cx="18%" cy="30%" r="70%">
          <stop offset="0%" stopColor="rgb(var(--flag-green))" stopOpacity="0.38" />
          <stop offset="100%" stopColor="rgb(var(--flag-green))" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1200" height="600" fill={`url(#${id})`} />
      <g fill="none" strokeLinejoin="round">
        <path d="M-40 -60 L1180 300 L-40 660" stroke="rgb(var(--flag-gold))" strokeOpacity="0.16" strokeWidth="1.5" />
        <path d="M-40 20 L960 300 L-40 580" stroke="rgb(255 255 255)" strokeOpacity="0.07" strokeWidth="1.5" />
        <path d="M-40 100 L640 300 L-40 500" stroke="rgb(var(--flag-gold))" strokeOpacity="0.1" strokeWidth="1.5" />
        <path d="M-40 180 L360 300 L-40 420" stroke="rgb(var(--flag-red))" strokeOpacity="0.28" strokeWidth="1.5" />
      </g>
    </svg>
  );
}
