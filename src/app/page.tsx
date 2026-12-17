import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  ClipboardCheck,
  Flag,
  HandCoins,
  HeartHandshake,
  LogIn,
  Search,
  ShieldCheck,
} from "lucide-react";
import { getBrandAssets } from "@/components/brand/assets";
import { BRAND } from "@/components/brand/brand";
import { SITE_CONTENT, confirmed } from "@/components/brand/site-content";
import { FindUs } from "@/components/landing/FindUs";
import { IconCard } from "@/components/landing/IconCard";
import { HERO_PHOTO, MINISTER_PHOTOS, PHOTOS } from "@/components/landing/photos";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import { REGIONS } from "@/components/landing/regions";
import {
  CARD_HOVER_GREEN,
  CARD_HOVER_ORANGE,
  CARD_TITLE,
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
  tint: "green" | "orange";
  hover: string;
  title: string;
  line?: string;
}

/* Parents and families: the landing page's main audience. */
const PARENT_CARDS: LinkCard[] = [
  {
    href: "/search",
    icon: BadgeCheck,
    tint: "green",
    hover: CARD_HOVER_GREEN,
    title: "Check a centre is licensed",
    line: "Search the public list of licensed centres.",
  },
  {
    href: "/login?role=PARENT&next=/parent/subsidy",
    icon: HandCoins,
    tint: "orange",
    hover: CARD_HOVER_ORANGE,
    title: "Get help with childcare costs",
    line: "Apply for the childcare subsidy online.",
  },
  {
    href: "/help#choosing-a-day-care",
    icon: ClipboardCheck,
    tint: "green",
    hover: CARD_HOVER_GREEN,
    title: "What to look for in a safe day care",
    line: "General guidance on choosing a centre.",
  },
  {
    href: "/public/report-concern",
    icon: Flag,
    tint: "orange",
    hover: CARD_HOVER_ORANGE,
    title: "Worried about a child?",
    line: "Report a concern to the agency.",
  },
];

/* Everyone else: providers, adoptive and foster families, CPA staff. */
const OTHER_SERVICES: LinkCard[] = [
  {
    href: "/register?as=APPLICANT",
    icon: Building2,
    tint: "orange",
    hover: CARD_HOVER_ORANGE,
    title: "Licence a day care centre",
  },
  {
    href: "/login?role=APPLICANT",
    icon: LogIn,
    tint: "green",
    hover: CARD_HOVER_GREEN,
    title: "Provider sign in",
  },
  {
    href: "/adoption",
    icon: HeartHandshake,
    tint: "orange",
    hover: CARD_HOVER_ORANGE,
    title: "Adopt or foster a child",
  },
  {
    href: "/login?role=REGULATOR",
    icon: ShieldCheck,
    tint: "green",
    hover: CARD_HOVER_GREEN,
    title: "CPA staff sign in",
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
                  href="#parents"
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
        {/* Parents and families                                            */}
        {/* -------------------------------------------------------------- */}
        <section id="parents" aria-labelledby="parents-heading">
          <div className={SECTION}>
            <SectionHeading id="parents-heading" title="For parents and families" />

            <div className={`${SECTION_BODY} card p-5 sm:p-6`}>
              <h3 className={CARD_TITLE}>Find a licensed day care near you</h3>
              <form
                action="/search"
                method="get"
                role="search"
                aria-label="Find a licensed day care"
                className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.4fr)_auto]"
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

              <h4 id="regions-heading" className="mt-8 text-base font-semibold text-foreground">
                Or browse by region
              </h4>
              <ol aria-labelledby="regions-heading" className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-5">
                {REGIONS.map((region) => (
                  <li key={region.number} className="min-w-0">
                    <Link
                      href={`/search?region=${region.number}`}
                      className={`group flex h-full min-h-[4.5rem] items-center gap-2 rounded-lg border border-line bg-background px-3 py-3 transition-[border-color,box-shadow] duration-150 motion-reduce:transition-none sm:gap-3 sm:px-4 ${CARD_HOVER_GREEN}`}
                    >
                      <span
                        aria-hidden="true"
                        className="tabular w-8 shrink-0 font-display text-[1.75rem] leading-none text-gold-600 transition-colors group-hover:text-gold-800 group-focus-visible:text-gold-800 sm:w-9 sm:text-[2rem]"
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

            <div className="mt-6 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <Photo
                photo={PHOTOS.reading}
                sizes="(min-width: 1500px) 540px, (min-width: 1024px) 38vw, 100vw"
                className="aspect-[3/2] w-full lg:aspect-auto lg:h-full"
              />
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {PARENT_CARDS.map((card) => (
                  <IconCard key={card.title} icon={card.icon} tint={card.tint} title={card.title} line={card.line} href={card.href} hover={card.hover} />
                ))}
              </ul>
            </div>
          </div>
        </section>
        <WaveDivider from="--background" to="--surface" />

        {/* -------------------------------------------------------------- */}
        {/* Other services                                                  */}
        {/* -------------------------------------------------------------- */}
        <section id="services" aria-labelledby="services-heading" className="bg-surface">
          <div className={SECTION}>
            <SectionHeading id="services-heading" title="Other services" />
            <ul className={`${SECTION_BODY} grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4`}>
              {OTHER_SERVICES.map((card) => (
                <IconCard key={card.title} icon={card.icon} tint={card.tint} title={card.title} href={card.href} hover={card.hover} className="bg-background" />
              ))}
            </ul>
          </div>
        </section>
        <WaveDivider from="--surface" to="--gold-50" flip />

        {/* -------------------------------------------------------------- */}
        {/* From the Ministry                                               */}
        {/* -------------------------------------------------------------- */}
        <section id="ministry" aria-labelledby="ministry-heading" className="bg-gold-50">
          <div
            className={`${SECTION} grid grid-cols-1 items-center gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]`}
          >
            <div className="min-w-0">
              <SectionHeading id="ministry-heading" title="From the Ministry" />
              <figure className={SECTION_BODY}>
                {ministerMessage && (
                  <blockquote className="max-w-[34rem] font-display text-[1.375rem] leading-normal text-foreground [hanging-punctuation:first_last] lg:text-2xl lg:leading-normal">
                    <p className="-indent-[0.4em]">&ldquo;{ministerMessage}&rdquo;</p>
                  </blockquote>
                )}
                <figcaption className={`${ministerMessage ? "mt-6" : ""} border-l-4 border-gold-500 pl-4`}>
                  {ministerName && <p className="text-lg font-semibold text-foreground">{ministerName}</p>}
                  <p className="text-base text-muted">{minister.title}</p>
                </figcaption>
              </figure>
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
