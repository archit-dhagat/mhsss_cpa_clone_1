import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandMark } from "@/components/brand/BrandMark";
import { BRAND } from "@/components/brand/brand";
import { Photo, type PhotoSource } from "@/components/ui/photo";
import { ThemeToggle } from "@/components/ui/theme-toggle";

/**
 * Two-pane frame shared by sign-in and account creation: a solid green
 * identity panel with one photograph (large screens) beside the form.
 */
export function AuthShell({
  heading,
  photo,
  children,
}: {
  /** One short statement on the green panel. */
  heading: string;
  /** Photograph shown above the statement. No text is laid over it. */
  photo?: PhotoSource;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-background lg:flex-row">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-3 focus:text-base focus:font-medium focus:text-foreground focus:shadow-overlay"
      >
        Skip to main content
      </a>

      {/* Identity panel */}
      <aside className="hidden bg-masthead text-paper lg:flex lg:w-[44%] lg:max-w-[40rem] lg:flex-col">
        <div className="flex flex-1 flex-col justify-between gap-8 p-10 xl:p-14">
          <Link href="/" className="inline-flex min-h-[3rem] items-center self-start rounded-md focus-visible:outline-paper" aria-label="Childcare Portal home">
            <BrandMark variant="agency" tone="inverse" size="md" />
          </Link>
          <div className="max-w-md">
            {photo && (
              <Photo photo={photo} sizes="(min-width: 1280px) 440px, 36vw" className="mb-8 aspect-[4/3] w-full" />
            )}
            <h2 className="text-display-sm text-paper">{heading}</h2>
          </div>
          <p className="text-sm text-paper/75">
            {BRAND.ministry} <span aria-hidden="true">·</span> {BRAND.country}
          </p>
        </div>
        <div className="flag-rule" aria-hidden="true" />
      </aside>

      {/* Form column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 px-4 py-2 sm:px-8 lg:py-4">
          <Link href="/" className="inline-flex min-h-[3rem] items-center rounded-md lg:hidden" aria-label="Childcare Portal home">
            <BrandMark variant="product" size="sm" />
          </Link>
          <Link
            href="/"
            className="hidden min-h-[3rem] items-center gap-2 rounded text-base font-medium text-ink-700 underline-offset-4 hover:underline lg:inline-flex"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            Home
          </Link>
          <ThemeToggle />
        </header>
        <div className="flag-rule lg:hidden" aria-hidden="true" />
        <main id="main-content" className="flex flex-1 items-start justify-center px-4 pb-12 pt-8 sm:px-8 lg:items-center lg:pt-4">
          <div className="w-full max-w-[28rem]">{children}</div>
        </main>
      </div>
    </div>
  );
}
