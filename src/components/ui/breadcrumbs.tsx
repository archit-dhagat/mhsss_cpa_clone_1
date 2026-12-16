import * as React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

export interface Crumb {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items, className }: { items: Crumb[]; className?: string }) {
  if (items.length === 0) return null;
  return (
    <nav aria-label="Breadcrumb" className={cn("min-w-0 overflow-hidden", className)}>
      <ol className="flex min-w-0 items-center gap-1 text-[0.9375rem] text-muted">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li
              key={`${item.label}-${i}`}
              // Phones show only the last two crumbs, so a deep path never scrolls sideways.
              className={cn("flex min-w-0 items-center gap-1", !last && "shrink-0", i < items.length - 2 && "hidden sm:flex")}
            >
              {i > 0 && (
                <ChevronRight
                  className={cn("h-3.5 w-3.5 shrink-0 text-ink-400", i === items.length - 2 && "hidden sm:block")}
                  aria-hidden="true"
                />
              )}
              {item.href && !last ? (
                <Link
                  href={item.href}
                  className="rounded px-1.5 py-2 underline-offset-4 transition-colors hover:text-foreground hover:underline"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={last ? "page" : undefined}
                  className={cn("truncate px-1.5 py-2", last && "font-medium text-foreground")}
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
