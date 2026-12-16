import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  ClipboardCheck,
  FileText,
  HandCoins,
  Landmark,
  MapPin,
  ScrollText,
  Search,
  Users,
} from "lucide-react";
import { Arrowhead } from "@/components/brand/Arrowhead";
import { BrandMark } from "@/components/brand/BrandMark";
import { BRAND } from "@/components/brand/brand";
import { REGIONS } from "@/components/landing/regions";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const TASKS = [
  {
    href: "/search",
    icon: Search,
    title: "Find a licensed day care",
    body: "Check that a centre is licensed, see its capacity and when it was last inspected.",
    cta: "Search the register",
  },
  {
    href: "/register?as=APPLICANT",
    icon: Building2,
    title: "Register or licence a centre",
    body: "Apply online, upload your documents and follow your application through to a decision.",
    cta: "Start an application",
  },
  {
    href: "/register?as=PARENT",
    icon: HandCoins,
    title: "Working-parent childcare subsidy",
    body: "Working parents can apply for help with the cost of day care at a licensed centre.",
    cta: "Apply for the subsidy",
  },
] as const;

const AUDIENCES = [
  {
    icon: Search,
    title: "Public",
    body: "Look up any licensed centre. No account needed.",
    primary: { href: "/search", label: "Open the register" },
  },
  {
    icon: Building2,
    title: "Providers",
    body: "Day care centres and home-based services applying for, or renewing, a licence.",
    primary: { href: "/login?role=APPLICANT", label: "Provider sign in" },
    secondary: { href: "/register?as=APPLICANT", label: "Create an account" },
  },
  {
    icon: Users,
    title: "Parents",
    body: "Apply for the childcare subsidy and keep track of your application.",
    primary: { href: "/login?role=PARENT", label: "Parent sign in" },
    secondary: { href: "/register?as=PARENT", label: "Create an account" },
  },
  {
    icon: Landmark,
    title: "CPA staff",
    body: "Licensing officers and inspectors reviewing applications and visiting centres.",
    primary: { href: "/login?role=REGULATOR", label: "Staff sign in" },
  },
] as const;

const STEPS = [
  { icon: FileText, title: "Apply online", body: "Tell us about your centre, the children you will care for and who runs it." },
  { icon: ScrollText, title: "Send your documents", body: "Upload what the checklist asks for. An officer reviews each one and tells you if anything is missing." },
  { icon: ClipboardCheck, title: "Inspection visit", body: "An inspector visits the centre and records what they find against the standards." },
  { icon: Building2, title: "Licence decision", body: "When the standards are met, the licence is issued and the centre appears in the public register." },
] as const;

export default function Landing() {
  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2.5 focus:text-sm focus:font-medium focus:text-foreground focus:shadow-overlay"
      >
        Skip to main content
      </a>

      {/* ---------------------------------------------------------------- */}
      {/* Masthead + hero share one deep-green field                        */}
      {/* ---------------------------------------------------------------- */}
      <header className="absolute inset-x-0 top-0 z-10 text-paper">
        <div className="mx-auto flex h-16 w-full max-w-page items-center gap-3 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex min-w-0 items-center rounded-md py-1 focus-visible:outline-paper" aria-label="Childcare Portal home">
            <BrandMark variant="product" tone="inverse" size="md" className="md:hidden" />
            <BrandMark variant="agency" tone="inverse" size="md" className="hidden md:inline-flex" />
          </Link>
          <nav aria-label="Main" className="ml-auto flex shrink-0 items-center gap-1 text-sm font-medium">
            <Link
              href="/search"
              className="hidden rounded-md px-3 py-2 text-paper/80 transition-colors hover:bg-paper/10 hover:text-paper focus-visible:outline-paper lg:inline-flex"
            >
              Find a day care
            </Link>
            <Link
              href="/register"
              className="hidden rounded-md px-3 py-2 text-paper/80 transition-colors hover:bg-paper/10 hover:text-paper focus-visible:outline-paper sm:inline-flex"
            >
              Create account
            </Link>
            <ThemeToggle tone="inverse" />
            <Link
              href="/login"
              className="btn ml-1 border border-paper/25 bg-paper/10 text-paper hover:bg-paper/20 focus-visible:outline-paper"
            >
              Sign in
            </Link>
          </nav>
        </div>
      </header>

      <main id="main-content" className="flex flex-1 flex-col">
        <div className="relative isolate overflow-hidden bg-masthead pt-16 text-paper">
          <Arrowhead className="-z-10" />
          <section className="relative mx-auto grid w-full max-w-page gap-x-12 gap-y-10 px-4 pb-14 pt-8 sm:px-6 sm:pt-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:px-8 lg:pb-20 lg:pt-14">
            {/* Left: what this is, and the main action */}
            <div className="flex min-w-0 flex-col justify-center">
              <p className="animate-rise-in text-xs font-semibold uppercase tracking-[0.14em] text-paper/70">
                {BRAND.agency} <span aria-hidden="true">·</span> {BRAND.country}
              </p>
              <h1
                className="mt-4 animate-rise-in text-display text-paper [animation-delay:60ms]"
                style={{ fontVariationSettings: '"wght" 520, "SOFT" 40' }}
              >
                Licensed childcare, in{" "}
                <span className="relative whitespace-nowrap" style={{ color: "rgb(var(--flag-gold))" }}>
                  every region
                </span>{" "}
                of Guyana.
              </h1>
              <p className="mt-5 max-w-xl animate-rise-in text-[1.0625rem] leading-relaxed text-paper/80 [animation-delay:120ms] sm:text-lg">
                Find a licensed day care centre, apply to register and licence your own centre, or apply for the
                working-parent childcare subsidy.
              </p>

              <form
                action="/search"
                method="get"
                role="search"
                className="mt-8 flex max-w-xl animate-rise-in flex-col gap-2 [animation-delay:180ms] sm:flex-row"
              >
                <label htmlFor="hero-search" className="sr-only">
                  Search for a licensed day care by centre name, town or village
                </label>
                <div className="relative min-w-0 flex-1">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-[1.125rem] w-[1.125rem] -translate-y-1/2 text-[rgb(92_102_93)]"
                    aria-hidden="true"
                  />
                  <input
                    id="hero-search"
                    name="q"
                    type="search"
                    autoComplete="off"
                    placeholder="Centre name, town or village"
                    data-own-focus=""
                    className="h-12 w-full rounded-lg border border-transparent bg-paper pl-11 pr-4 text-base text-[rgb(23_27_24)] shadow-md placeholder:text-[rgb(110_120_111)] focus:outline-none focus:ring-4 focus:ring-[rgb(var(--flag-gold)/0.45)]"
                  />
                </div>
                <button type="submit" className="btn-accent h-12 shrink-0 rounded-lg px-6 text-[0.9375rem] font-semibold focus-visible:outline-paper">
                  Find a day care
                </button>
              </form>

              <ul className="mt-6 flex animate-rise-in flex-wrap gap-x-6 gap-y-2 text-sm [animation-delay:240ms]">
                <li>
                  <Link href="/register?as=APPLICANT" className="group inline-flex items-center gap-1.5 rounded py-1 font-medium text-paper/90 underline-offset-4 hover:text-paper hover:underline focus-visible:outline-paper">
                    Licence a centre
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </Link>
                </li>
                <li>
                  <Link href="/register?as=PARENT" className="group inline-flex items-center gap-1.5 rounded py-1 font-medium text-paper/90 underline-offset-4 hover:text-paper hover:underline focus-visible:outline-paper">
                    Apply for the childcare subsidy
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </Link>
                </li>
              </ul>
            </div>

            {/* Right: the ten regions, as schematic tiles */}
            <section aria-labelledby="regions-heading" className="min-w-0 animate-rise-in [animation-delay:200ms]">
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 id="regions-heading" className="font-sans text-sm font-semibold tracking-normal text-paper" style={{ fontVariationSettings: "normal" }}>
                  Browse licensed centres by region
                </h2>
                <p className="text-xs text-paper/60">Schematic list, not a map</p>
              </div>
              <ol className="grid grid-cols-2 gap-2">
                {REGIONS.map((region) => (
                  <li key={region.number} className="min-w-0">
                    <Link
                      href={`/search?region=${region.number}`}
                      className="group flex h-full min-h-[4.5rem] items-center gap-3 rounded-lg border border-paper/10 bg-paper/[0.05] px-3 py-2.5 transition-[background-color,border-color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:border-[rgb(var(--flag-gold)/0.55)] hover:bg-paper/[0.1] focus-visible:outline-paper sm:px-3.5"
                    >
                      <span
                        aria-hidden="true"
                        className="tabular w-8 shrink-0 text-center font-display text-[1.75rem] leading-none sm:w-9 sm:text-[2rem]"
                        style={{ color: "rgb(var(--flag-gold))", fontVariationSettings: '"wght" 480, "SOFT" 60' }}
                      >
                        {region.number}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-2xs font-semibold uppercase tracking-[0.1em] text-paper/60">
                          Region {region.number}
                        </span>
                        <span className="mt-0.5 block text-[0.8125rem] font-semibold leading-snug text-paper sm:text-sm">
                          {region.name}
                        </span>
                        <span className="mt-0.5 hidden items-center gap-1 text-xs text-paper/60 sm:flex">
                          <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                          {region.town}
                        </span>
                      </span>
                      <ArrowUpRight
                        className="hidden h-4 w-4 shrink-0 text-paper/40 transition-colors group-hover:text-paper sm:block"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          </section>
          <div className="flag-rule relative" aria-hidden="true" />
        </div>

      {/* ---------------------------------------------------------------- */}
      {/* Three things people come here to do                               */}
      {/* ---------------------------------------------------------------- */}
      <section aria-labelledby="tasks-heading" className="mx-auto w-full max-w-page px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">Services</p>
          <h2 id="tasks-heading" className="mt-2 text-display-sm">
            What would you like to do?
          </h2>
        </div>
        <ul className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
          {TASKS.map(({ href, icon: Icon, title, body, cta }) => (
            <li key={title}>
              <Link
                href={href}
                className="card group flex h-full flex-col p-6 transition-[border-color,box-shadow,transform] duration-200 ease-out hover:-translate-y-1 hover:border-brand-300 hover:shadow-lg"
              >
                <span
                  aria-hidden="true"
                  className="flex h-11 w-11 items-center justify-center rounded-lg bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-200 transition-colors group-hover:bg-primary group-hover:text-primary-fg group-hover:ring-primary"
                >
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-5 text-lg text-foreground">{title}</h3>
                <p className="mt-2 flex-1 text-[0.9375rem] leading-relaxed text-muted">{body}</p>
                <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700">
                  {cta}
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Entry points per audience                                         */}
      {/* ---------------------------------------------------------------- */}
      <section aria-labelledby="audience-heading" className="border-y border-line bg-surface">
        <div className="mx-auto w-full max-w-page px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">Sign in</p>
            <h2 id="audience-heading" className="mt-2 text-display-sm">
              Choose your way in
            </h2>
          </div>
          <ul className="mt-8 grid grid-cols-1 gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-0 lg:divide-x lg:divide-line">
            {AUDIENCES.map((audience) => {
              const Icon = audience.icon;
              return (
                <li key={audience.title} className="flex flex-col lg:px-6 lg:first:pl-0 lg:last:pr-0">
                  <Icon className="h-5 w-5 text-brand-700" aria-hidden="true" />
                  <h3 className="mt-3 text-base text-foreground">{audience.title}</h3>
                  <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted">{audience.body}</p>
                  <div className="mt-4 flex min-h-[4.75rem] flex-col items-start gap-2">
                    <Link href={audience.primary.href} className="btn-outline">
                      {audience.primary.label}
                    </Link>
                    {"secondary" in audience && (
                      <Link
                        href={audience.secondary.href}
                        className="rounded py-1 text-sm font-medium text-brand-700 underline-offset-4 hover:underline"
                      >
                        {audience.secondary.label}
                      </Link>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* How licensing works                                               */}
      {/* ---------------------------------------------------------------- */}
      <section aria-labelledby="steps-heading" className="mx-auto w-full max-w-page px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">For providers</p>
          <h2 id="steps-heading" className="mt-2 text-display-sm">
            How a centre gets its licence
          </h2>
        </div>
        <ol className="mt-10 grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ icon: Icon, title, body }, i) => (
            <li key={title} className="relative">
              <div className="flex items-center gap-3">
                <span
                  className="tabular flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-fg"
                  aria-hidden="true"
                >
                  {i + 1}
                </span>
                <span aria-hidden="true" className="h-px flex-1 bg-line-strong" />
                <Icon className="h-5 w-5 shrink-0 text-ink-400" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-base text-foreground">
                <span className="sr-only">Step {i + 1}: </span>
                {title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{body}</p>
            </li>
          ))}
        </ol>
        <div className="mt-10 flex flex-wrap items-center gap-3">
          <Link href="/register?as=APPLICANT" className="btn-primary">
            Start an application
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link href="/login?role=APPLICANT" className="btn-ghost">
            I already have an account
          </Link>
        </div>
      </section>

      </main>

      {/* ---------------------------------------------------------------- */}
      {/* Footer                                                            */}
      {/* ---------------------------------------------------------------- */}
      <footer className="mt-auto border-t border-line bg-surface">
        <div className="mx-auto flex w-full max-w-page flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <BrandMark variant="agency" size="sm" />
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
            <Link href="/search" className="rounded py-1 hover:text-foreground hover:underline">
              Find a day care
            </Link>
            <Link href="/register" className="rounded py-1 hover:text-foreground hover:underline">
              Create account
            </Link>
            <Link href="/login" className="rounded py-1 hover:text-foreground hover:underline">
              Sign in
            </Link>
          </nav>
        </div>
        <div className="border-t border-line">
          <p className="mx-auto w-full max-w-page px-4 py-4 text-xs text-muted sm:px-6 lg:px-8">
            {BRAND.product} <span aria-hidden="true">·</span> {BRAND.ministry}. Demonstration environment: the centres
            and people shown are sample data.
          </p>
        </div>
      </footer>
    </div>
  );
}
