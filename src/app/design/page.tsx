import type { Metadata } from "next";
import Link from "next/link";
import { BrandMark } from "@/components/brand/BrandMark";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Gallery } from "./Gallery";

export const metadata: Metadata = {
  title: "Design system",
  robots: { index: false, follow: false },
};

const SECTIONS = [
  ["rules", "Design rules"],
  ["palette", "Palette"],
  ["type", "Typography"],
  ["actions", "Buttons"],
  ["forms", "Forms"],
  ["status", "Badges and status"],
  ["data", "Data display"],
  ["overlays", "Overlays"],
  ["navigation", "Navigation"],
  ["photos", "Photographs"],
  ["feedback", "Feedback"],
  ["brand", "Brand"],
] as const;

/** Internal reference: every UI component and the palette, in both themes. */
export default function DesignSystemPage() {
  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="mx-auto flex h-16 w-full max-w-page items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex min-h-[3rem] min-w-0 items-center rounded-md" aria-label="Childcare Portal home">
            <BrandMark variant="product" size="sm" />
          </Link>
          <div className="flex items-center gap-2">
            <span className="hidden text-sm text-muted sm:inline">Design system</span>
            <ThemeToggle />
          </div>
        </div>
        <div className="flag-rule" aria-hidden="true" />
      </header>

      <div className="mx-auto w-full max-w-page px-4 py-8 sm:px-6 lg:grid lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-10 lg:px-8 lg:py-12">
        <nav aria-label="Sections" className="hidden lg:block">
          <ul className="sticky top-24 space-y-0.5 text-base">
            {SECTIONS.map(([id, label]) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="flex min-h-[2.75rem] items-center rounded-md px-3 text-ink-700 transition-colors hover:bg-ink-100 hover:text-foreground"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <main id="main-content" className="min-w-0">
          <h1 className="text-display-sm">Design system</h1>
          <p className="mt-2 max-w-2xl text-lg text-muted">Internal reference for everyone building the portal.</p>
          <Gallery />
        </main>
      </div>
    </div>
  );
}
