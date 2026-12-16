import Link from "next/link";
import { ArrowRight, Building2, HandCoins, Search } from "lucide-react";
import { BrandMark } from "@/components/brand/BrandMark";
import { BRAND } from "@/components/brand/brand";
import { SITE_CONTENT } from "@/components/brand/site-content";
import { LandingMenu } from "@/components/landing/LandingMenu";
import { HERO_SLIDES, MINISTER_PHOTOS, PHOTOS } from "@/components/landing/photos";
import { REGIONS } from "@/components/landing/regions";
import { InfoTip } from "@/components/ui/InfoTip";
import { Photo, type PhotoSource } from "@/components/ui/photo";
import { Slideshow } from "@/components/ui/slideshow";
import { WaveDivider } from "@/components/ui/WaveDivider";
import { ThemeToggle } from "@/components/ui/theme-toggle";

/* Every explanation below sits behind an "i" button; cards carry a title only. */

/* Clickable cards: border and a 1px ring of the same colour on hover and keyboard
   focus, so the edge reads as 2px without shifting layout. */
const CARD_HOVER_GREEN =
  "ring-1 ring-transparent hover:border-primary hover:ring-primary focus-within:border-primary focus-within:ring-primary";
const CARD_HOVER_ORANGE =
  "ring-1 ring-transparent hover:border-gold-600 hover:ring-gold-600 focus-within:border-gold-600 focus-within:ring-gold-600";

const TASKS = [
  {
    href: "/search",
    icon: Search,
    tint: "bg-brand-50 text-brand-700",
    hover: CARD_HOVER_GREEN,
    title: "Find a licensed day care",
  },
  {
    href: "/register?as=APPLICANT",
    icon: Building2,
    tint: "bg-gold-50 text-gold-700",
    hover: CARD_HOVER_ORANGE,
    title: "Licence a day care centre",
  },
  {
    href: "/register?as=PARENT",
    icon: HandCoins,
    tint: "bg-brand-50 text-brand-700",
    hover: CARD_HOVER_GREEN,
    title: "Apply for the childcare subsidy",
  },
] as const;

interface Audience {
  title: string;
  info: string;
  /** Hover / focus border colour (one of the card hover sets). */
  hover: string;
  photo: PhotoSource;
  primary: { href: string; label: string };
  secondary?: { href: string; label: string };
}

const AUDIENCES: Audience[] = [
  {
    title: "Providers",
    hover: CARD_HOVER_ORANGE,
    info: "For day care centres and home-based services that are applying for a licence or renewing one.",
    photo: PHOTOS.classroomTable,
    primary: { href: "/login?role=APPLICANT", label: "Provider sign in" },
    secondary: { href: "/register?as=APPLICANT", label: "Create an account" },
  },
  {
    title: "Parents",
    hover: CARD_HOVER_GREEN,
    info: "Apply for the childcare subsidy and see how your application is going.",
    photo: PHOTOS.reading,
    primary: { href: "/login?role=PARENT", label: "Parent sign in" },
    secondary: { href: "/register?as=PARENT", label: "Create an account" },
  },
  {
    title: "CPA staff",
    hover: CARD_HOVER_GREEN,
    info: "For licensing officers and inspectors of the Childcare and Protection Agency.",
    photo: PHOTOS.staffWalking,
    primary: { href: "/login?role=REGULATOR", label: "Staff sign in" },
  },
];

const STEPS = [
  { title: "Apply online", info: "Tell us about your centre, the children you will care for and who runs it." },
  { title: "Send your documents", info: "Upload what the checklist asks for. An officer checks each one and tells you if anything is missing." },
  { title: "Inspection visit", info: "An inspector visits your centre and records what they find." },
  { title: "Licence decision", info: "When the standards are met, your licence is issued and your centre is listed for the public." },
] as const;

/** Public header links: the wide nav row and the small-screen menu. */
const LANDING_LINKS = [
  { href: "/search", label: "Find a day care" },
  { href: "/register", label: "Create account" },
];

const NAV_LINK =
  "h-12 items-center rounded-md px-4 text-base font-medium text-ink-700 transition-colors hover:bg-brand-50 hover:text-brand-800";

export default function Landing() {
  const minister = SITE_CONTENT.minister;

  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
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
            {LANDING_LINKS.map((link) => (
              <Link key={link.href} href={link.href} className={`hidden lg:inline-flex ${NAV_LINK}`}>
                {link.label}
              </Link>
            ))}
            <ThemeToggle className="hidden lg:inline-flex" />
            <LandingMenu links={LANDING_LINKS} />
            <Link href="/login" className="btn-primary h-12 px-3.5 sm:px-5">
              Sign in
            </Link>
          </nav>
        </div>
        <div className="flag-rule" aria-hidden="true" />
      </header>

      <main id="main-content" className="flex flex-1 flex-col">
        {/* -------------------------------------------------------------- */}
        {/* Hero: one job, find a day care                                  */}
        {/* -------------------------------------------------------------- */}
        <div className="bg-brand-50">
          <section
            aria-labelledby="hero-heading"
            className="mx-auto grid w-full max-w-page grid-cols-1 items-center gap-x-12 gap-y-8 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:px-8"
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold uppercase tracking-[0.12em] text-brand-700">
                {BRAND.agency} <span aria-hidden="true">·</span> {BRAND.country}
              </p>
              <h1 id="hero-heading" className="mt-4 max-w-xl text-display" style={{ fontVariationSettings: '"wght" 540' }}>
                Safe, licensed childcare in{" "}
                <span className="whitespace-nowrap text-gold-600">
                  every region
                </span>
                .
              </h1>
              <p className="mt-4 max-w-xl text-lg leading-relaxed text-ink-700 sm:text-xl">
                Find a licensed day care near you.
              </p>

              <form action="/search" method="get" role="search" className="mt-8 flex w-full max-w-xl flex-col gap-2 sm:flex-row sm:items-stretch">
                <label htmlFor="hero-search" className="sr-only">
                  Centre name, town or village
                </label>
                <div className="relative min-w-0 flex-1">
                  <Search
                    className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-600"
                    aria-hidden="true"
                  />
                  <input
                    id="hero-search"
                    name="q"
                    type="search"
                    autoComplete="off"
                    placeholder="Centre name, town or village"
                    data-own-focus=""
                    className="h-14 w-full rounded-lg border border-line-strong bg-surface pl-12 pr-4 text-lg text-foreground shadow-xs placeholder:text-ink-600 hover:border-ink-400 focus:border-focus focus:outline-none focus:ring-4 focus:ring-focus/25"
                  />
                </div>
                <button
                  type="submit"
                  className="btn-accent h-14 w-full shrink-0 rounded-lg px-6 text-lg font-semibold sm:w-auto"
                >
                  Find a day care
                </button>
              </form>
            </div>

            <Slideshow
              slides={HERO_SLIDES}
              label="Photographs of children and staff"
              sizes="(min-width: 1500px) 760px, (min-width: 1024px) 50vw, 100vw"
              className="w-full"
              frameClassName="aspect-[4/3] rounded-2xl"
            />
          </section>

          {/* The ten regions, as schematic tiles */}
          <section aria-labelledby="regions-heading" className="border-t border-brand-100">
            <div className="mx-auto w-full max-w-page px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
              <h2
                id="regions-heading"
                className="mb-4 font-sans text-lg font-semibold tracking-normal text-foreground"
                style={{ fontVariationSettings: "normal" }}
              >
                Browse by region
              </h2>
              <ol className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                {REGIONS.map((region) => (
                  <li key={region.number} className="min-w-0">
                    <Link
                      href={`/search?region=${region.number}`}
                      className={`group flex h-full min-h-[5.25rem] items-center gap-2 rounded-lg border border-line bg-surface px-3 py-3 sm:gap-3 sm:px-4 shadow-xs transition-[border-color,box-shadow] duration-150 motion-reduce:transition-none ${CARD_HOVER_GREEN}`}
                    >
                      <span
                        aria-hidden="true"
                        className="tabular w-8 shrink-0 font-display text-[1.75rem] leading-none sm:w-9 sm:text-[2rem] text-gold-600 transition-colors group-hover:text-gold-800 group-focus-visible:text-gold-800"
                        style={{ fontVariationSettings: '"wght" 500' }}
                      >
                        {region.number}
                      </span>
                      <span className="min-w-0 flex-1 text-[0.9375rem] font-semibold leading-snug text-foreground">
                        <span className="sr-only">Region {region.number}: </span>
                        {region.name}
                      </span>
                    </Link>
                  </li>
                ))}

              </ol>
            </div>
          </section>
        </div>
        <WaveDivider from="--brand-50" to="--background" flip />

        {/* -------------------------------------------------------------- */}
        {/* Three things people come here to do                             */}
        {/* -------------------------------------------------------------- */}
        <section aria-labelledby="tasks-heading" className="mx-auto w-full max-w-page px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <h2 id="tasks-heading" className="text-display-sm">
            How can we help you?
          </h2>
          <ul className="mt-7 grid grid-cols-1 gap-4 lg:grid-cols-3">
            {TASKS.map(({ href, icon: Icon, tint, hover, title }) => (
              <li
                key={title}
                className={`card group relative flex h-full min-h-[5.5rem] items-center gap-4 p-5 transition-[border-color,box-shadow] duration-150 hover:shadow-md motion-reduce:transition-none ${hover}`}
              >
                <span
                  aria-hidden="true"
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg ${tint}`}
                >
                  <Icon className="h-6 w-6" />
                </span>
                <h3 className="min-w-0 flex-1 text-lg leading-snug text-foreground">
                  <Link href={href} className="rounded outline-none after:absolute after:inset-0 after:rounded-xl">
                    {title}
                  </Link>
                </h3>
                <ArrowRight
                  className="h-5 w-5 shrink-0 text-gold-600 transition-transform duration-150 group-focus-within:translate-x-1 group-hover:translate-x-1 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </li>
            ))}
          </ul>
        </section>
        <WaveDivider from="--background" to="--surface" />

        {/* -------------------------------------------------------------- */}
        {/* Entry points per audience                                       */}
        {/* -------------------------------------------------------------- */}
        <section aria-labelledby="audience-heading" className="bg-surface">
          <div className="mx-auto w-full max-w-page px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
            <h2 id="audience-heading" className="text-display-sm">
              Sign in
            </h2>
            <p className="mt-2 text-lg text-muted">Choose who you are.</p>
            <ul className="mx-auto mt-8 grid max-w-md grid-cols-1 gap-6 lg:max-w-none lg:grid-cols-3">
              {AUDIENCES.map((audience) => (
                <li
                  key={audience.title}
                  className={`card flex h-full flex-col overflow-hidden transition-[border-color,box-shadow] duration-150 hover:shadow-md motion-reduce:transition-none ${audience.hover}`}
                >
                  <Photo
                    photo={audience.photo}
                    sizes="(min-width: 1500px) 460px, (min-width: 1024px) 31vw, (min-width: 480px) 448px, 92vw"
                    className="aspect-[16/9] w-full rounded-none"
                  />
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-center gap-1">
                      <h3 className="text-xl text-foreground">{audience.title}</h3>
                      <InfoTip label={`About: ${audience.title}`}>{audience.info}</InfoTip>
                    </div>
                    <div className="mt-auto flex flex-col items-center gap-1 pt-4">
                      <Link href={audience.primary.href} className="btn-outline w-full sm:w-auto sm:min-w-[13rem]">
                        {audience.primary.label}
                      </Link>
                      {audience.secondary ? (
                        <Link
                          href={audience.secondary.href}
                          className="inline-flex min-h-[3rem] items-center rounded px-2 text-base font-medium text-brand-700 underline underline-offset-4 hover:no-underline"
                        >
                          {audience.secondary.label}
                        </Link>
                      ) : (
                        <span aria-hidden="true" className="hidden min-h-[3rem] lg:block" />
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <WaveDivider from="--surface" to="--gold-50" flip />

        {/* -------------------------------------------------------------- */}
        {/* From the Ministry                                               */}
        {/* -------------------------------------------------------------- */}
        <section aria-labelledby="ministry-heading" className="bg-gold-50">
          <div className="mx-auto grid w-full max-w-page px-4 py-12 sm:px-6 lg:px-8 lg:py-16 grid-cols-1 items-center gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <div className="min-w-0">
              <h2 id="ministry-heading" className="text-display-sm">
                From the Ministry
              </h2>
              <div className="mt-5 border-l-4 border-gold-500 pl-4">
                {minister.name && <p className="font-display text-2xl text-foreground">{minister.name}</p>}
                <p className="text-lg font-medium text-ink-700">{minister.title}</p>
              </div>
              {minister.message && (
                <blockquote className="mt-5 max-w-xl text-lg leading-relaxed text-foreground">{minister.message}</blockquote>
              )}
            </div>
            {/* Shown below natural size so the small source files stay sharp. */}
            <ul className="mx-auto grid w-full max-w-[26rem] grid-cols-2 gap-3 sm:max-w-none sm:grid-cols-3 sm:grid-rows-2">
              {MINISTER_PHOTOS.map((photo, i) => (
                <li key={photo.src.src} className={i === 0 ? "col-span-2 sm:row-span-2" : undefined}>
                  <Photo
                    photo={photo}
                    sizes={
                      i === 0
                        ? "(min-width: 1400px) 500px, (min-width: 1024px) 36vw, (min-width: 640px) 60vw, 92vw"
                        : "(min-width: 1400px) 245px, (min-width: 1024px) 18vw, (min-width: 640px) 30vw, 45vw"
                    }
                    className={i === 0 ? "aspect-[4/3] w-full sm:h-full" : "aspect-[4/3] w-full"}
                  />
                </li>
              ))}
            </ul>
          </div>
        </section>
        <WaveDivider from="--gold-50" to="--surface" />

        {/* -------------------------------------------------------------- */}
        {/* How licensing works                                             */}
        {/* -------------------------------------------------------------- */}
        <section aria-labelledby="steps-heading" className="bg-surface">
          <div className="mx-auto w-full max-w-page px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
            <h2 id="steps-heading" className="text-display-sm">
              How a centre gets its licence
            </h2>
            <p className="mt-2 text-lg text-muted">Four steps.</p>
            <ol className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map(({ title, info }, i) => (
                <li key={title} className="flex min-h-[4.5rem] items-center gap-3 rounded-xl border border-line bg-background px-4 py-3">
                  <span
                    className="tabular flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-lg font-semibold text-brand-700 ring-1 ring-inset ring-brand-200"
                    aria-hidden="true"
                  >
                    {i + 1}
                  </span>
                  <h3 className="min-w-0 flex-1 text-lg leading-snug text-foreground">
                    <span className="sr-only">Step {i + 1}: </span>
                    {title}
                  </h3>
                  <InfoTip label={`About step ${i + 1}: ${title}`} align="end">
                    {info}
                  </InfoTip>
                </li>
              ))}
            </ol>
            <div className="mt-8">
              <Link href="/register?as=APPLICANT" className="btn-primary">
                Start an application
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* ---------------------------------------------------------------- */}
      {/* Footer                                                            */}
      {/* ---------------------------------------------------------------- */}
      <footer className="bg-[rgb(var(--deep))] text-[rgb(var(--deep-fg))]">
        <div className="flag-rule" aria-hidden="true" />
        <div className="mx-auto flex w-full max-w-page flex-col gap-5 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <BrandMark variant="agency" tone="inverse" size="sm" />
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 text-base text-paper/90">
            <Link href="/search" className="inline-flex min-h-[3rem] items-center rounded underline-offset-4 hover:underline focus-visible:outline-paper">
              Find a day care
            </Link>
            <Link href="/register" className="inline-flex min-h-[3rem] items-center rounded underline-offset-4 hover:underline focus-visible:outline-paper">
              Create account
            </Link>
            <Link href="/login" className="inline-flex min-h-[3rem] items-center rounded underline-offset-4 hover:underline focus-visible:outline-paper">
              Sign in
            </Link>
          </nav>
        </div>
        <div className="border-t border-paper/15">
          <p className="mx-auto w-full max-w-page px-4 py-4 text-sm text-paper/75 sm:px-6 lg:px-8">
            {BRAND.ministry} <span aria-hidden="true">·</span> Demonstration: sample data.
          </p>
        </div>
      </footer>
    </div>
  );
}
