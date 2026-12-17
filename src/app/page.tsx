import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  ClipboardCheck,
  Flag,
  HandCoins,
  HeartHandshake,
  House,
  Search,
} from "lucide-react";
import { getBrandAssets } from "@/components/brand/assets";
import { BRAND } from "@/components/brand/brand";
import { SITE_CONTENT, confirmed } from "@/components/brand/site-content";
import { FindUs } from "@/components/landing/FindUs";
import { IconCard } from "@/components/landing/IconCard";
import { HERO_PHOTO, MINISTER_PHOTOS } from "@/components/landing/photos";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import { REGIONS } from "@/components/landing/regions";
import {
  CARD_HOVER_GREEN,
  CARD_HOVER_ORANGE,
  CARD_HOVER_RED,
  CONTAINER,
  SECTION,
  SECTION_BODY,
  SectionHeading,
} from "@/components/landing/Section";
import { Photo } from "@/components/ui/photo";
import { WaveDivider } from "@/components/ui/WaveDivider";

type IconType = typeof Search;

interface LinkCard {
  href: string;
  icon: IconType;
  tint: "green" | "orange" | "red";
  hover: string;
  title: string;
  line: string;
}

/* Quick start: every public service, one card each. */
const SERVICES: LinkCard[] = [
  {
    href: "/search",
    icon: Search,
    tint: "green",
    hover: CARD_HOVER_GREEN,
    title: "Find a licensed day care",
    line: "Search by centre, town or region.",
  },
  {
    href: "/search",
    icon: BadgeCheck,
    tint: "green",
    hover: CARD_HOVER_GREEN,
    title: "Check a centre is licensed",
    line: "See a centre's licence status.",
  },
  {
    href: "/login?role=PARENT&next=/parent/subsidy",
    icon: HandCoins,
    tint: "orange",
    hover: CARD_HOVER_ORANGE,
    title: "Apply for the childcare subsidy",
    line: "Help with childcare costs.",
  },
  {
    href: "/help#choosing-a-day-care",
    icon: ClipboardCheck,
    tint: "green",
    hover: CARD_HOVER_GREEN,
    title: "What to look for in a safe day care",
    line: "Guidance on choosing a centre.",
  },
  {
    href: "/adoption",
    icon: HeartHandshake,
    tint: "orange",
    hover: CARD_HOVER_ORANGE,
    title: "Adopt a child",
    line: "Give a child a permanent home.",
  },
  {
    href: "/adoption/apply?type=foster",
    icon: House,
    tint: "orange",
    hover: CARD_HOVER_ORANGE,
    title: "Become a foster parent",
    line: "Care for a child in your home.",
  },
  {
    href: "/register?as=APPLICANT&next=/applicant/apply",
    icon: Building2,
    tint: "green",
    hover: CARD_HOVER_GREEN,
    title: "Licence a day care centre",
    line: "Apply and track it online.",
  },
  {
    href: "/public/report-concern",
    icon: Flag,
    tint: "red",
    hover: CARD_HOVER_RED,
    title: "Report a concern",
    line: "Tell us if a child is at risk.",
  },
];

export default function Landing() {
  const minister = SITE_CONTENT.minister;
  const ministerName = confirmed(minister.name);
  const ministerMessage = confirmed(minister.message);
  const { logo, logoReversed } = getBrandAssets();
  const heroLogo = logoReversed ?? logo;

  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <PublicHeader />

      <main id="main-content" className="flex flex-1 flex-col">
        {/* -------------------------------------------------------------- */}
        {/* Hero: one full-width band. Agency identity directly on the deep  */}
        {/* green (left), the photograph to the right edge with a soft seam. */}
        {/* Small screens: photograph on top, green block below.             */}
        {/* -------------------------------------------------------------- */}
        <section aria-labelledby="hero-heading" className="relative overflow-hidden bg-[rgb(var(--deep))] text-paper">
          <div className="relative h-[16.25rem] sm:h-[20rem] md:h-[22rem] lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[55%]">
            <Photo
              photo={HERO_PHOTO}
              priority
              sizes="(min-width: 1024px) 55vw, 100vw"
              className="h-full w-full rounded-none bg-transparent"
            />
            {/* Soft seam into the green: left edge on wide screens, bottom edge when stacked. */}
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[rgb(var(--deep))] to-transparent lg:inset-y-0 lg:left-0 lg:right-auto lg:h-auto lg:w-[14%] lg:bg-gradient-to-r"
            />
          </div>

          <div className={`${CONTAINER} relative lg:flex lg:h-[min(640px,78vh)] lg:min-h-[34rem] lg:items-center`}>
            <div className="pb-10 pt-6 sm:pb-12 sm:pt-8 lg:w-[45%] lg:py-12 lg:pr-12">
              <div className="flex items-center gap-4">
                {heroLogo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={heroLogo}
                    alt={BRAND.agency}
                    className={`h-14 w-auto shrink-0 sm:h-16 ${logoReversed ? "" : "rounded-lg bg-paper px-2 py-1.5"}`}
                  />
                ) : null}
                <p className="min-w-0 text-sm font-medium leading-snug text-paper/80">
                  Government of {BRAND.country}
                  <br />
                  {BRAND.ministry}
                </p>
              </div>
              <h1
                id="hero-heading"
                className="mt-6 font-display text-[2.25rem] leading-[1.08] tracking-tight sm:text-[2.75rem] xl:text-[3.25rem]"
              >
                {BRAND.agency}
              </h1>
              <p className="mt-4 max-w-xl text-lg leading-relaxed text-paper/85 sm:text-xl">{SITE_CONTENT.agencyStrapline}</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/public/report-concern" className="btn-accent h-14 px-6 text-lg font-semibold">
                  Report a concern
                </Link>
                <a
                  href="#quick-start"
                  className="btn h-14 border-2 border-paper/80 bg-transparent px-6 text-lg font-semibold text-paper hover:bg-paper/10"
                >
                  Our services
                </a>
              </div>
              <a
                href="#ministry"
                className="group mt-7 inline-flex min-h-[3rem] items-center gap-2 rounded text-base font-semibold text-paper underline decoration-paper/50 underline-offset-4 hover:decoration-paper focus-visible:outline-paper"
              >
                {ministerMessage ? "A message from the Minister" : "From the Ministry"}
                <ArrowRight
                  className="h-5 w-5 shrink-0 transition-transform duration-150 group-hover:translate-x-1 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </a>
            </div>
          </div>
        </section>

        {/* -------------------------------------------------------------- */}
        {/* Quick start: every service, one card each                       */}
        {/* -------------------------------------------------------------- */}
        <section id="quick-start" aria-labelledby="quick-start-heading" className="scroll-mt-6">
          <div className={SECTION}>
            <SectionHeading id="quick-start-heading" title="Quick start" lead="Choose what you need to do." />
            <ul className={`${SECTION_BODY} grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4`}>
              {SERVICES.map((card) => (
                <IconCard key={card.title} icon={card.icon} tint={card.tint} title={card.title} line={card.line} href={card.href} hover={card.hover} />
              ))}
            </ul>
          </div>
        </section>
        <WaveDivider from="--background" to="--surface" />

        {/* -------------------------------------------------------------- */}
        {/* Browse centres by region                                        */}
        {/* -------------------------------------------------------------- */}
        <section id="regions" aria-labelledby="regions-heading" className="bg-surface">
          <div className={SECTION}>
            <SectionHeading
              id="regions-heading"
              title="Browse centres by region"
              lead="See licensed centres in each of Guyana's 10 regions."
            />

            <form
              action="/search"
              method="get"
              role="search"
              aria-label="Find a licensed day care"
              className={`${SECTION_BODY} grid grid-cols-1 gap-3 rounded-xl border border-line bg-background p-5 shadow-xs sm:grid-cols-2 sm:p-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.4fr)_auto]`}
            >
              <div className="min-w-0 sm:col-span-2 lg:col-span-1">
                <label htmlFor="home-q" className="label">
                  Centre, town or village
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-600"
                    aria-hidden="true"
                  />
                  <input id="home-q" name="q" type="search" autoComplete="off" className="input h-12 pl-11" />
                </div>
              </div>
              <div className="min-w-0">
                <label htmlFor="home-region" className="label">
                  Region
                </label>
                <select id="home-region" name="region" defaultValue="" className="input h-12">
                  <option value="">All regions</option>
                  {REGIONS.map((r) => (
                    <option key={r.number} value={r.number}>
                      Region {r.number} · {r.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <button type="submit" className="btn-accent h-12 w-full px-6 text-lg font-semibold lg:w-auto">
                  <Search className="h-5 w-5" aria-hidden="true" />
                  Search
                </button>
              </div>
            </form>

            <ol aria-label="Regions" className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {REGIONS.map((region) => (
                <li key={region.number} className="min-w-0">
                  <Link
                    href={`/search?region=${region.number}`}
                    className={`group flex h-full min-h-[4.5rem] items-center gap-3 rounded-lg border border-line bg-background px-4 py-3 transition-[border-color,box-shadow] duration-150 motion-reduce:transition-none ${CARD_HOVER_GREEN}`}
                  >
                    <span
                      aria-hidden="true"
                      className="tabular w-9 shrink-0 font-display text-[2rem] leading-none text-gold-600 transition-colors duration-150 group-hover:text-gold-800 group-focus-visible:text-gold-800 motion-reduce:transition-none"
                      style={{ fontVariationSettings: '"wght" 500' }}
                    >
                      {region.number}
                    </span>
                    <span className="min-w-0 flex-1 text-base font-semibold leading-snug text-foreground">
                      <span className="sr-only">Region {region.number}: </span>
                      {region.name}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </section>
        <WaveDivider from="--surface" to="--gold-50" flip />

        {/* -------------------------------------------------------------- */}
        {/* From the Ministry: one photograph, then heading, quote,         */}
        {/* attribution and link on one shared left edge.                   */}
        {/* -------------------------------------------------------------- */}
        <section id="ministry" aria-labelledby="ministry-heading" className="bg-gold-50">
          <div
            className={`${SECTION} grid grid-cols-1 items-center gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]`}
          >
            <Photo
              photo={MINISTER_PHOTOS[0]}
              sizes="(min-width: 1500px) 560px, (min-width: 1024px) 40vw, 100vw"
              className="aspect-[16/10] w-full lg:aspect-[5/4]"
            />
            <div className="min-w-0">
              <SectionHeading id="ministry-heading" title="From the Ministry" />
              <figure className={`${SECTION_BODY} border-l-[3px] border-gold-500 pl-5`}>
                {ministerMessage && (
                  <blockquote className="max-w-[32rem] font-display text-2xl leading-snug text-foreground [text-wrap:balance]">
                    <p className="[text-wrap:balance]">&ldquo;{ministerMessage}&rdquo;</p>
                  </blockquote>
                )}
                <figcaption className={ministerMessage ? "mt-5" : undefined}>
                  {ministerName && <p className="text-base font-semibold text-foreground">{ministerName}</p>}
                  <p className="text-sm text-muted">{minister.title}</p>
                </figcaption>
              </figure>
              <Link
                href="/about#ministry"
                className="group mt-6 inline-flex min-h-[2.75rem] items-center gap-2 rounded text-base font-semibold text-brand-700 underline decoration-brand-700/40 underline-offset-4 transition-[text-decoration-color] duration-150 hover:decoration-brand-700 motion-reduce:transition-none"
              >
                Read the Minister&rsquo;s message
                <ArrowRight
                  className="h-5 w-5 shrink-0 transition-transform duration-150 group-hover:translate-x-1 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>
        </section>
        <WaveDivider from="--gold-50" to="--background" />

        {/* -------------------------------------------------------------- */}
        {/* Find us                                                         */}
        {/* -------------------------------------------------------------- */}
        <FindUs />
      </main>

      <PublicFooter />
    </div>
  );
}
