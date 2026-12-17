import Link from "next/link";
import { BrandMark } from "@/components/brand/BrandMark";
import { BRAND } from "@/components/brand/brand";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { AboutMenu } from "./AboutMenu";
import { LandingMenu } from "./LandingMenu";

/** Public header links: the wide nav row and the small-screen menu. */
const PUBLIC_LINKS = [
  { href: "/search", label: "Find a day care" },
  { href: "/adoption", label: "Adoption" },
  { href: "/register", label: "Create account" },
];

/** Agency pages: an "About" menu in the wide header, a group in the small-screen menu and footer. */
export const AGENCY_LINKS = [
  { href: "/about", label: "About us" },
  { href: "/news", label: "News" },
  { href: "/media", label: "Media" },
  { href: "/contact", label: "Contact us" },
];

const NAV_LINK =
  "h-12 items-center rounded-md px-4 text-base font-medium text-ink-700 transition-colors hover:bg-brand-50 hover:text-brand-800";

const FOOTER_LINK =
  "inline-flex min-h-[3rem] items-center rounded underline-offset-4 hover:underline focus-visible:outline-paper";

/** Skip link + white masthead shared by the public pages (landing, adoption). */
export function PublicHeader() {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-3 focus:text-base focus:font-medium focus:text-foreground focus:shadow-overlay"
      >
        Skip to main content
      </a>
      <header className="relative z-10 bg-masthead text-masthead-fg shadow-sm">
        <div className="mx-auto flex h-[4.5rem] w-full max-w-page items-center gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
          <Link href="/" className="flex min-h-[3rem] min-w-0 shrink items-center rounded-md" aria-label="Childcare Portal home">
            <BrandMark variant="product" size="sm" compact className="sm:hidden" />
            <BrandMark variant="product" size="md" className="hidden sm:inline-flex xl:hidden" />
            <BrandMark variant="agency" size="md" className="hidden xl:inline-flex" />
          </Link>
          <nav aria-label="Main" className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
            {PUBLIC_LINKS.slice(0, 2).map((link) => (
              <Link key={link.href} href={link.href} className={`hidden lg:inline-flex ${NAV_LINK}`}>
                {link.label}
              </Link>
            ))}
            <AboutMenu links={AGENCY_LINKS} className="hidden lg:inline-flex" />
            {PUBLIC_LINKS.slice(2).map((link) => (
              <Link key={link.href} href={link.href} className={`hidden lg:inline-flex ${NAV_LINK}`}>
                {link.label}
              </Link>
            ))}
            <ThemeToggle className="hidden lg:inline-flex" />
            <LandingMenu links={PUBLIC_LINKS} agencyLinks={AGENCY_LINKS} />
            <Link href="/login" className="btn-primary h-12 px-3.5 sm:px-5">
              Sign in
            </Link>
          </nav>
        </div>
        <div className="flag-rule" aria-hidden="true" />
      </header>
    </>
  );
}

/** Deep green footer shared by the public pages. */
export function PublicFooter() {
  return (
    <footer className="bg-[rgb(var(--deep))] text-[rgb(var(--deep-fg))]">
      <div className="flag-rule" aria-hidden="true" />
      <div className="mx-auto flex w-full max-w-page flex-col gap-5 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <BrandMark variant="agency" tone="inverse" size="sm" />
        <nav aria-label="Footer" className="flex flex-col text-base text-paper/90 md:items-end">
          {[[...PUBLIC_LINKS, { href: "/login", label: "Sign in" }], AGENCY_LINKS].map((group, i) => (
            <ul key={i} className="flex flex-wrap gap-x-6">
              {group.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={FOOTER_LINK}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          ))}
        </nav>
      </div>
      <div className="border-t border-paper/15">
        <p className="mx-auto w-full max-w-page px-4 py-4 text-sm text-paper/75 sm:px-6 lg:px-8">
          {BRAND.ministry} <span aria-hidden="true">·</span> Demonstration: sample data.
        </p>
      </div>
    </footer>
  );
}
