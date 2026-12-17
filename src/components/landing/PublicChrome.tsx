import Link from "next/link";
import { BrandMark } from "@/components/brand/BrandMark";
import { BRAND } from "@/components/brand/brand";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { getSession } from "@/lib/session";
import { toPublicAccount, type PublicAccount } from "@/lib/roles";
import { AboutMenu } from "./AboutMenu";
import { AccountMenu } from "./AccountMenu";
import { ConcernBanner } from "./ConcernBanner";
import { LandingMenu } from "./LandingMenu";

/** Public header links: the wide nav row, the small-screen menu and the footer. */
const PUBLIC_LINKS = [
  { href: "/public/report-concern", label: "Child protection" },
  { href: "/search", label: "Childcare" },
  { href: "/adoption", label: "Adoption and foster care" },
];

/** Registration: in the small-screen menu and the footer only (also reachable from /login). */
const ACCOUNT_LINK = { href: "/register", label: "Create account" };

/** Agency pages: an "About" menu in the wide header, a group in the small-screen menu and footer. */
export const AGENCY_LINKS = [
  { href: "/about", label: "About us" },
  { href: "/services", label: "Our services" },
  { href: "/news", label: "News" },
  { href: "/media", label: "Media" },
  { href: "/contact", label: "Contact us" },
];

const NAV_LINK =
  "h-12 items-center whitespace-nowrap rounded-md px-3 xl:px-4 text-base font-medium text-ink-700 transition-colors hover:bg-brand-50 hover:text-brand-800";

const FOOTER_LINK =
  "inline-flex min-h-[3rem] items-center rounded underline-offset-4 hover:underline focus-visible:outline-paper";

/**
 * Display-safe account details for the signed-in visitor, or null. Reads the
 * verified session (signature and expiry checked) on the server; reading the
 * cookie also makes every page using this chrome dynamic, so a personalised
 * header is never cached and served to someone else.
 */
async function publicAccount(): Promise<PublicAccount | null> {
  const session = await getSession();
  return session ? toPublicAccount(session) : null;
}

/**
 * Skip link, the slim "Child in danger?" alert strip (off on the Report a
 * concern page) and the white masthead, whose bottom edge is the flag rule.
 * Signed in: an account menu replaces "Sign in" and "Create account" is hidden.
 */
export async function PublicHeader({ concernBanner = true }: { concernBanner?: boolean } = {}) {
  const account = await publicAccount();
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-3 focus:text-base focus:font-medium focus:text-foreground focus:shadow-overlay"
      >
        Skip to main content
      </a>
      {concernBanner && <ConcernBanner />}
      <header className="relative z-10 bg-masthead text-masthead-fg shadow-sm">
        <div className="mx-auto flex h-[4.5rem] w-full max-w-page items-center gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
          <Link href="/" className="flex min-h-[3rem] min-w-0 shrink items-center rounded-md" aria-label="Childcare Portal home">
            <BrandMark variant="product" size="sm" compact className="sm:hidden" />
            <BrandMark variant="product" size="md" className="hidden sm:inline-flex lg:hidden" />
            {/* 1024 to 1279: the logos alone, so the full nav row fits. */}
            <BrandMark variant="product" size="md" logoOnly className="hidden lg:inline-flex xl:hidden" />
            <BrandMark variant="agency" size="md" className="hidden xl:inline-flex" />
          </Link>
          <nav aria-label="Main" className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
            {PUBLIC_LINKS.map((link) => (
              <Link key={link.href} href={link.href} className={`hidden lg:inline-flex ${NAV_LINK}`}>
                {link.label}
              </Link>
            ))}
            <AboutMenu links={AGENCY_LINKS} className="hidden lg:inline-flex" />
            <ThemeToggle className="hidden lg:inline-flex" />
            <LandingMenu
              links={account ? PUBLIC_LINKS : [...PUBLIC_LINKS, ACCOUNT_LINK]}
              agencyLinks={AGENCY_LINKS}
              account={account}
            />
            {account ? (
              <AccountMenu account={account} />
            ) : (
              <Link href="/login" className="btn-primary h-12 px-3.5 sm:px-5">
                Sign in
              </Link>
            )}
          </nav>
        </div>
        <div className="flag-rule" aria-hidden="true" />
      </header>
    </>
  );
}

/** Deep green footer shared by the public pages. */
export async function PublicFooter() {
  const account = await publicAccount();
  const accountLinks = account
    ? [{ href: account.homeHref, label: "My dashboard" }]
    : [ACCOUNT_LINK, { href: "/login", label: "Sign in" }];
  return (
    <footer className="bg-[rgb(var(--deep))] text-[rgb(var(--deep-fg))]">
      <div className="flag-rule" aria-hidden="true" />
      <div className="mx-auto flex w-full max-w-page flex-col gap-5 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
        <BrandMark variant="agency" tone="inverse" size="sm" />
        <nav aria-label="Footer" className="flex flex-col text-base text-paper/90 md:items-end">
          {[[...PUBLIC_LINKS, ...accountLinks], AGENCY_LINKS].map((group, i) => (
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
