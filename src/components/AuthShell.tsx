import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Arrowhead } from "@/components/brand/Arrowhead";
import { BrandMark } from "@/components/brand/BrandMark";
import { BRAND } from "@/components/brand/brand";
import { ThemeToggle } from "@/components/ui/theme-toggle";

/**
 * Two-pane frame shared by sign-in and account creation: a deep-green
 * identity panel (large screens) beside the form.
 */
export function AuthShell({
  heading,
  lead,
  points,
  children,
}: {
  /** Statement on the green panel. */
  heading: string;
  lead: string;
  points?: string[];
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-background lg:flex-row">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2.5 focus:text-sm focus:font-medium focus:text-foreground focus:shadow-overlay"
      >
        Skip to main content
      </a>

      {/* Identity panel */}
      <aside className="relative isolate hidden overflow-hidden bg-masthead text-paper lg:flex lg:w-[44%] lg:max-w-[40rem] lg:flex-col">
        <Arrowhead className="-z-10" />
        <div className="flex flex-1 flex-col justify-between p-10 xl:p-14">
          <Link href="/" className="inline-flex self-start rounded-md focus-visible:outline-paper" aria-label="Childcare Portal home">
            <BrandMark variant="agency" tone="inverse" size="md" />
          </Link>
          <div className="max-w-md">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-paper/70">{BRAND.product}</p>
            <h2 className="mt-3 text-display-sm text-paper">{heading}</h2>
            <p className="mt-4 text-base leading-relaxed text-paper/80">{lead}</p>
            {points && points.length > 0 && (
              <ul className="mt-8 space-y-3 text-[0.9375rem] text-paper/90">
                {points.map((point) => (
                  <li key={point} className="flex gap-3">
                    <span
                      aria-hidden="true"
                      className="mt-[0.55rem] h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: "rgb(var(--flag-gold))" }}
                    />
                    {point}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <p className="text-xs text-paper/60">
            {BRAND.ministry} <span aria-hidden="true">·</span> {BRAND.country}
          </p>
        </div>
        <div className="flag-rule" aria-hidden="true" />
      </aside>

      {/* Form column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 px-4 py-3 sm:px-8 lg:py-5">
          <Link href="/" className="inline-flex items-center rounded-md lg:hidden" aria-label="Childcare Portal home">
            <BrandMark variant="product" size="sm" />
          </Link>
          <Link
            href="/"
            className="hidden items-center gap-1.5 rounded py-1 text-sm font-medium text-muted transition-colors hover:text-foreground lg:inline-flex"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to home
          </Link>
          <ThemeToggle />
        </header>
        <div className="flag-rule lg:hidden" aria-hidden="true" />
        <main id="main-content" className="flex flex-1 items-start justify-center px-4 pb-12 pt-8 sm:px-8 lg:items-center lg:pt-4">
          <div className="w-full max-w-[27.5rem]">{children}</div>
        </main>
      </div>
    </div>
  );
}
