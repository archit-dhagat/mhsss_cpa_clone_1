import { cn } from "@/lib/cn";

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "animate-shimmer rounded-md bg-[linear-gradient(90deg,rgb(var(--ink-100))_25%,rgb(var(--ink-200))_50%,rgb(var(--ink-100))_75%)] bg-[length:200%_100%]",
        className
      )}
      {...props}
    />
  );
}
