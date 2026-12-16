import Link from "next/link";
import { ArrowRight, Building2, HandCoins, Search } from "lucide-react";
import { BrandMark } from "@/components/brand/BrandMark";
import { BRAND } from "@/components/brand/brand";
import { SITE_CONTENT } from "@/components/brand/site-content";
import { HERO_SLIDES, MINISTER_PHOTOS, PHOTOS } from "@/components/landing/photos";
import { REGIONS } from "@/components/landing/regions";
import { InfoTip } from "@/components/ui/InfoTip";
import { Photo, type PhotoSource } from "@/components/ui/photo";
import { Slideshow } from "@/components/ui/slideshow";
import { ThemeToggle } from "@/components/ui/theme-toggle";

/* Every explanation below sits behind an "i" button; cards carry a title only. */

const TASKS = [
  {
    href: "/search",
    icon: Search,
    title: "Find a licensed day care",
    info: "Check that a centre is licensed. See how many children it can take and when it was last inspected.",
  },
  {
    href: "/register?as=APPLICANT",
    icon: Building2,
    title: "Licence a day care centre",
    info: "Apply online, send your documents and follow your application until a decision is made.",
  },
  {
    href: "/register?as=PARENT",
    icon: HandCoins,
    title: "Apply for the childcare subsidy",
    info: "Working parents can apply for help with the cost of day care at a licensed centre.",
  },
] as const;

interface Audience {
  title: string;
  info: string;
  photo: PhotoSource;
  primary: { href: string; label: string };
  secondary?: { href: string; label: string };
}

const AUDIENCES: Audience[] = [
  {
    title: "Public",
    info: "Anyone can look up a licensed centre. You do not need an account.",
    photo: PHOTOS.earlyChildhood,
    primary: { href: "/search", label: "Find a day care" },
  },
  {
    title: "Providers",
    info: "For day care centres and home-based services that are applying for a licence or renewing one.",
    photo: PHOTOS.classroomTable,
    primary: { href: "/login?role=APPLICANT", label: "Provider sign in" },
    secondary: { href: "/register?as=APPLICANT", label: "Create an account" },
  },
  {
    title: "Parents",
    info: "Apply for the childcare subsidy and see how your application is going.",
    photo: PHOTOS.reading,
    primary: { href: "/login?role=PARENT", label: "Parent sign in" },
    secondary: { href: "/register?as=PARENT", label: "Create an account" },
  },
  {
    title: "CPA staff",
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

const NAV_LINK =
  "rounded-md px-3 py-3 text-paper/85 transition-colors hover:bg-paper/10 hover:text-paper focus-visible:outline-paper";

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

      <header className="bg-masthead text-paper">
        <div className="mx-auto flex h-[4.5rem] w-full max-w-page items-center gap-3 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex min-h-[3rem] min-w-0 items-center rounded-md focus-visible:outline-paper" aria-label="Childcare Portal home">
            <BrandMark variant="product" tone="inverse" size="md" className="md:hidden" />
            <BrandMark variant="agency" tone="inverse" size="md" className="hidden md:inline-flex" />
          </Link>
          <nav aria-label="Main" className="ml-auto flex shrink-0 items-center gap-1 text-base font-medium">
            <Link href="/search" className={`hidden lg:inline-flex ${NAV_LINK}`}>
              Find a day care
            </Link>
            <Link href="/register" className={`hidden sm:inline-flex ${NAV_LINK}`}>
              Create account
            </Link>
            <ThemeToggle tone="inverse" className="hidden sm:inline-flex" />
            <Link
              href="/login"
              className="btn ml-1 border border-paper/30 bg-transparent text-paper hover:bg-paper/10 focus-visible:outline-paper"
            >
              Sign in
            </Link>
          </nav>
        </div>
      </header>

      <main id="main-content" className="flex flex-1 flex-col">
        {/* -------------------------------------------------------------- */}
        {/* Hero: one job, find a day care                                  */}
        {/* -------------------------------------------------------------- */}
        <div className="bg-masthead text-paper">
          <section
            aria-labelledby="hero-heading"
            className="mx-auto grid w-full max-w-page grid-cols-1 items-center gap-x-14 gap-y-10 px-4 pb-10 pt-6 sm:px-6 sm:pt-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:px-8 lg:pb-14 lg:pt-10"
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold uppercase tracking-[0.12em] text-paper/75">
                {BRAND.agency} <span aria-hidden="true">·</span> {BRAND.country}
              </p>
              <h1 id="hero-heading" className="mt-4 text-display text-paper" style={{ fontVariationSettings: '"wght" 540' }}>
                Safe, licensed childcare in{" "}
                <span className="whitespace-nowrap" style={{ color: "rgb(var(--flag-gold))" }}>
                  every region
                </span>
                .
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-paper/85 sm:text-xl">
                Find a licensed day care near you.
              </p>

              <form action="/search" method="get" role="search" className="mt-6 flex max-w-xl flex-col gap-2.5 sm:flex-row">
                <label htmlFor="hero-search" className="sr-only">
                  Centre name, town or village
                </label>
                <div className="relative min-w-0 flex-1">
                  <Search
                    className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[rgb(79_88_80)]"
                    aria-hidden="true"
                  />
                  <input
                    id="hero-search"
                    name="q"
                    type="search"
                    autoComplete="off"
                    placeholder="Centre name, town or village"
                    data-own-focus=""
                    className="h-14 w-full rounded-lg border border-transparent bg-paper pl-12 pr-4 text-lg text-[rgb(23_27_24)] placeholder:text-[rgb(79_88_80)] focus:outline-none focus:ring-4 focus:ring-[rgb(var(--flag-gold)/0.55)]"
                  />
                </div>
                <button
                  type="submit"
                  className="btn-accent h-14 shrink-0 rounded-lg px-7 text-lg font-semibold focus-visible:outline-paper"
                >
                  Find a day care
                </button>
              </form>
            </div>

            <Slideshow
              slides={HERO_SLIDES}
              label="Photographs of children and staff"
              sizes="(min-width: 1400px) 620px, (min-width: 1024px) 44vw, (min-width: 640px) 576px, 92vw"
              className="mx-auto w-full max-w-xl lg:max-w-none"
              frameClassName="aspect-[4/3] rounded-2xl"
            />
          </section>

          {/* The ten regions, as schematic tiles */}
          <section aria-labelledby="regions-heading" className="border-t border-paper/15">
            <div className="mx-auto w-full max-w-page px-4 pb-12 pt-8 sm:px-6 lg:px-8 lg:pb-14">
              <div className="mb-4 flex items-center gap-1">
                <h2
                  id="regions-heading"
                  className="font-sans text-lg font-semibold tracking-normal text-paper"
                  style={{ fontVariationSettings: "normal" }}
                >
                  Choose your region
                </h2>
                <InfoTip label="About the regions" tone="inverse">
                  Pick your region to see the licensed day care centres there. This is a list of Guyana&apos;s ten
                  regions, not a map.
                </InfoTip>
              </div>
              <ol className="grid grid-cols-2 gap-2.5 md:grid-cols-5">
                {REGIONS.map((region) => (
                  <li key={region.number} className="min-w-0">
                    <Link
                      href={`/search?region=${region.number}`}
                      className="flex h-full min-h-[4.75rem] items-center gap-3 rounded-lg border border-paper/20 px-3 py-2.5 transition-colors hover:border-[rgb(var(--flag-gold))] hover:bg-paper/10 focus-visible:outline-paper"
                    >
                      <span
                        aria-hidden="true"
                        className="tabular w-9 shrink-0 text-center font-display text-[2rem] leading-none"
                        style={{ color: "rgb(var(--flag-gold))", fontVariationSettings: '"wght" 500' }}
                      >
                        {region.number}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-semibold uppercase tracking-[0.08em] text-paper/75">
                          Region {region.number}
                        </span>
                        <span className="mt-0.5 block text-[0.9375rem] font-semibold leading-snug text-paper">
                          {region.name}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
          </section>
          <div className="flag-rule" aria-hidden="true" />
        </div>

        {/* -------------------------------------------------------------- */}
        {/* Three things people come here to do                             */}
        {/* -------------------------------------------------------------- */}
        <section aria-labelledby="tasks-heading" className="mx-auto w-full max-w-page px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <h2 id="tasks-heading" className="text-display-sm">
            What do you need to do?
          </h2>
          <ul className="mt-7 grid grid-cols-1 gap-4 lg:grid-cols-3">
            {TASKS.map(({ href, icon: Icon, title, info }) => (
              <li
                key={title}
                className="card group relative flex min-h-[5.5rem] items-center gap-4 p-4 transition-[border-color,box-shadow] duration-200 focus-within:border-brand-400 hover:border-brand-400 hover:shadow-md sm:p-5"
              >
                <span
                  aria-hidden="true"
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-fg"
                >
                  <Icon className="h-6 w-6" />
                </span>
                <h3 className="min-w-0 flex-1 text-lg leading-snug text-foreground">
                  <Link href={href} className="rounded outline-offset-4 after:absolute after:inset-0 after:rounded-xl">
                    {title}
                  </Link>
                </h3>
                <InfoTip label={`About: ${title}`} align="end" className="relative z-10">
                  {info}
                </InfoTip>
                <ArrowRight
                  className="h-5 w-5 shrink-0 text-brand-700 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </li>
            ))}
          </ul>
        </section>

        {/* -------------------------------------------------------------- */}
        {/* Entry points per audience                                       */}
        {/* -------------------------------------------------------------- */}
        <section aria-labelledby="audience-heading" className="border-y border-line bg-surface">
          <div className="mx-auto w-full max-w-page px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
            <h2 id="audience-heading" className="text-display-sm">
              Sign in
            </h2>
            <p className="mt-2 text-lg text-muted">Choose who you are.</p>
            <ul className="mt-7 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {AUDIENCES.map((audience) => (
                <li key={audience.title} className="flex flex-col">
                  <Photo
                    photo={audience.photo}
                    sizes="(min-width: 1400px) 320px, (min-width: 1024px) 23vw, (min-width: 640px) 46vw, 92vw"
                    className="aspect-[16/9] w-full"
                  />
                  <div className="mt-4 flex items-center gap-1">
                    <h3 className="text-xl text-foreground">{audience.title}</h3>
                    <InfoTip label={`About: ${audience.title}`}>{audience.info}</InfoTip>
                  </div>
                  <div className="mt-3 flex flex-col items-stretch gap-1 sm:items-start">
                    <Link href={audience.primary.href} className="btn-outline">
                      {audience.primary.label}
                    </Link>
                    {audience.secondary && (
                      <Link
                        href={audience.secondary.href}
                        className="inline-flex min-h-[3rem] items-center rounded px-1 text-base font-medium text-brand-700 underline underline-offset-4 hover:no-underline"
                      >
                        {audience.secondary.label}
                      </Link>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* -------------------------------------------------------------- */}
        {/* From the Ministry                                               */}
        {/* -------------------------------------------------------------- */}
        <section aria-labelledby="ministry-heading" className="mx-auto w-full max-w-page px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 items-center gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <div className="min-w-0">
              <h2 id="ministry-heading" className="text-display-sm">
                From the Ministry
              </h2>
              <div className="mt-5 border-l-4 border-gold-400 pl-4">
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

        {/* -------------------------------------------------------------- */}
        {/* How licensing works                                             */}
        {/* -------------------------------------------------------------- */}
        <section aria-labelledby="steps-heading" className="border-t border-line bg-surface">
          <div className="mx-auto w-full max-w-page px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
            <h2 id="steps-heading" className="text-display-sm">
              How a centre gets its licence
            </h2>
            <p className="mt-2 text-lg text-muted">Four steps.</p>
            <ol className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map(({ title, info }, i) => (
                <li key={title} className="flex min-h-[4.5rem] items-center gap-3 rounded-xl border border-line bg-background px-4 py-3">
                  <span
                    className="tabular flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-semibold text-primary-fg"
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
      <footer className="border-t border-line bg-background">
        <div className="mx-auto flex w-full max-w-page flex-col gap-5 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <BrandMark variant="agency" size="sm" />
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 text-base text-ink-700">
            <Link href="/search" className="inline-flex min-h-[3rem] items-center rounded underline-offset-4 hover:underline">
              Find a day care
            </Link>
            <Link href="/register" className="inline-flex min-h-[3rem] items-center rounded underline-offset-4 hover:underline">
              Create account
            </Link>
            <Link href="/login" className="inline-flex min-h-[3rem] items-center rounded underline-offset-4 hover:underline">
              Sign in
            </Link>
          </nav>
        </div>
        <div className="border-t border-line">
          <p className="mx-auto w-full max-w-page px-4 py-4 text-sm text-muted sm:px-6 lg:px-8">
            {BRAND.ministry} <span aria-hidden="true">·</span> Demonstration: sample data.
          </p>
        </div>
      </footer>
    </div>
  );
}
