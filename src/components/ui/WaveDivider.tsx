import { cn } from "@/lib/cn";

/**
 * Gentle wave between two landing sections whose backgrounds differ.
 *
 * `from` / `to` are colour token names (e.g. "--brand-50", "--background"):
 * the strip is painted in `from` and the wave in `to`, so it follows the
 * theme. One low sine period across the width; `flip` mirrors it so
 * consecutive dividers alternate.
 */
export function WaveDivider({
  from,
  to,
  flip = false,
  className,
}: {
  from: string;
  to: string;
  flip?: boolean;
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn("relative -mb-px h-3 w-full overflow-hidden sm:h-4 lg:h-6", className)}
      style={{ backgroundColor: `rgb(var(${from}))` }}
    >
      <svg
        viewBox="0 0 1440 24"
        preserveAspectRatio="none"
        focusable="false"
        className={cn("absolute inset-0 block h-full w-full", flip && "-scale-x-100")}
        style={{ fill: `rgb(var(${to}))` }}
      >
        <path d="M0 14C240 2 480 2 720 12S1200 22 1440 10V24H0Z" />
      </svg>
    </div>
  );
}
