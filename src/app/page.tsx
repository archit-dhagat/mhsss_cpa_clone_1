import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Building2,
  Flag,
  HandCoins,
  HeartHandshake,
  House,
  Search,
} from "lucide-react";
import { getBrandAssets } from "@/components/brand/assets";
import { BRAND } from "@/components/brand/brand";
import { SITE_CONTENT, confirmed } from "@/components/brand/site-content";
import { ArticleCard } from "@/components/articles/ArticleCard";
import { getArticle, type Article } from "@/content/articles";
import { FindUs } from "@/components/landing/FindUs";
import { IconCard } from "@/components/landing/IconCard";
import { HERO_PHOTO, MINISTER_PHOTOS, PHOTOS } from "@/components/landing/photos";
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
import { getSession, type Role } from "@/lib/session";
import { homeFor } from "@/lib/roles";

type IconType = typeof Search;

/* Sign in: one entry per kind of account. The sign-in form works out the portal from the account itself. */
const SIGN_IN = [
  {
    title: "Providers",
    roles: ["APPLICANT"] as Role[],
    hover: CARD_HOVER_ORANGE,
    photo: PHOTOS.earlyChildhood,
    primary: { href: "/login?role=APPLICANT", label: "Provider sign in" },
    secondary: { href: "/register?as=APPLICANT", label: "Create an account" },
  },
  {
    title: "Parents",
    roles: ["PARENT"] as Role[],
    hover: CARD_HOVER_GREEN,
    photo: PHOTOS.reading,
    primary: { href: "/login?role=PARENT", label: "Parent sign in" },
    secondary: { href: "/register?as=PARENT", label: "Create an account" },
  },
  {
    title: "CPA staff",
    roles: ["REGULATOR", "INSPECTOR", "ADMIN"] as Role[],
    hover: CARD_HOVER_GREEN,
    photo: PHOTOS.staffWalking,
    primary: { href: "/login?role=REGULATOR", label: "Staff sign in" },
  },
];

interface LinkCard {
  href: string;
  icon: IconType;
  tint: "green" | "orange" | "red";
  hover: string;
  title: string;
}

/* Quick start: every public service, one card each. */
const SERVICES: LinkCard[] = [
  {
    href: "/search",
    icon: Search,
    tint: "green",
    hover: CARD_HOVER_GREEN,
    title: "Find a licensed day care",
  },
  {
    href: "/search",
    icon: BadgeCheck,
    tint: "green",
    hover: CARD_HOVER_GREEN,
    title: "Check a centre is licensed",
  },
  {
    href: "/services/childcare-subsidy",
    icon: HandCoins,
    tint: "orange",
    hover: CARD_HOVER_ORANGE,
    title: "Childcare subsidy",
  },
  {
    href: "/services/adoption",
    icon: HeartHandshake,
    tint: "orange",
    hover: CARD_HOVER_ORANGE,
    title: "Adopt a child",
  },
  {
    href: "/services/foster-care",
    icon: House,
    tint: "orange",
    hover: CARD_HOVER_ORANGE,
    title: "Become a foster parent",
  },
  {
    href: "/services/day-care-licence",
    icon: Building2,
    tint: "green",
    hover: CARD_HOVER_GREEN,
    title: "Licence a day care centre",
  },
  {
    href: "/articles",
    icon: BookOpen,
    tint: "green",
    hover: CARD_HOVER_GREEN,
    title: "Advice and articles",
  },
  {
    href: "/public/report-concern",
    icon: Flag,
    tint: "red",
    hover: CARD_HOVER_RED,
    title: "Report a concern",
  },
];

/** One article each for parents, child protection and day care centres. */
const FEATURED_ARTICLES = ["settling-into-day-care", "signs-of-child-abuse", "safeguarding-policies-for-day-cares"]
  .map(getArticle)
  .filter((a): a is Article => Boolean(a));

export default async function Landing() {
  // Signed in: your own card goes to your dashboard and "Create an account" is hidden.
  const session = await getSession();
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
                <Link
                  href="/services"
                  className="btn h-14 border-2 border-paper/80 bg-transparent px-6 text-lg font-semibold text-paper hover:bg-paper/10"
                >
                  Our services
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* -------------------------------------------------------------- */}
        {/* Quick start: every service, one card each                       */}
        {/* -------------------------------------------------------------- */}
        <section id="quick-start" aria-labelledby="quick-start-heading" className="scroll-mt-6">
          <div className={SECTION}>
            <SectionHeading id="quick-start-heading" title="Quick start" />
            <ul className={`${SECTION_BODY} grid auto-rows-fr grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4`}>
              {SERVICES.map((card) => (
                <IconCard
                  key={card.title}
                  icon={card.icon}
                  tint={card.tint}
                  title={<span className="block [text-wrap:balance]">{card.title}</span>}
                  href={card.href}
                  hover={card.hover}
                  className="min-h-[4.75rem] gap-3 px-4 py-3"
                />
              ))}
            </ul>
          </div>
        </section>
        <WaveDivider from="--background" to="--gold-50" />

        {/* -------------------------------------------------------------- */}
        {/* From the Ministry: one photograph, then heading, quote,         */}
        {/* attribution and link on one shared left edge.                   */}
        {/* -------------------------------------------------------------- */}
        <section id="ministry" aria-labelledby="ministry-heading" className="bg-gold-50">
          <div
            className={`${SECTION} grid grid-cols-1 items-center gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]`}
          >
            {/* One lead photo and two beside it. Shown below natural size so the small source files stay sharp. */}
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:grid-rows-2">
              {MINISTER_PHOTOS.slice(0, 3).map((photo, i) => (
                <li key={photo.src.src} className={i === 0 ? "col-span-2 sm:row-span-2" : undefined}>
                  <Photo
                    photo={photo}
                    sizes={
                      i === 0
                        ? "(min-width: 1500px) 520px, (min-width: 1024px) 38vw, (min-width: 640px) 62vw, 100vw"
                        : "(min-width: 1500px) 250px, (min-width: 1024px) 19vw, (min-width: 640px) 31vw, 50vw"
                    }
                    className={i === 0 ? "aspect-[4/3] w-full sm:h-full" : "aspect-[4/3] w-full"}
                  />
                </li>
              ))}
            </ul>
            <div className="min-w-0">
              <SectionHeading id="ministry-heading" title="From the Ministry" />
              <figure className={`${SECTION_BODY} border-l-[3px] border-gold-500 pl-5`}>
                {ministerMessage && (
                  <blockquote className="max-w-[32rem] font-display text-xl leading-snug sm:text-2xl text-foreground [text-wrap:balance]">
                    <p className="[text-wrap:balance]">&ldquo;{ministerMessage}&rdquo;</p>
                  </blockquote>
                )}
                <figcaption className={ministerMessage ? "mt-5" : undefined}>
                  {ministerName && <p className="text-base font-semibold text-foreground">{ministerName}</p>}
                  <p className="text-sm text-muted">{minister.title}</p>
                </figcaption>
              </figure>
            </div>
          </div>
        </section>
        <WaveDivider from="--gold-50" to="--surface" flip />

        {/* -------------------------------------------------------------- */}
        {/* Sign in: providers, parents and CPA staff                       */}
        {/* -------------------------------------------------------------- */}
        <section id="sign-in" aria-labelledby="sign-in-heading" className="scroll-mt-6 bg-surface">
          <div className={SECTION}>
            <SectionHeading id="sign-in-heading" title="Sign in" />
            <ul className={`${SECTION_BODY} grid grid-cols-1 gap-6 md:grid-cols-3`}>
              {SIGN_IN.map((a) => (
                <li
                  key={a.title}
                  className={`card flex h-full flex-col overflow-hidden transition-[border-color,box-shadow] duration-150 hover:shadow-md motion-reduce:transition-none ${a.hover}`}
                >
                  <Photo
                    photo={a.photo}
                    sizes="(min-width: 1500px) 460px, (min-width: 768px) 31vw, 92vw"
                    className="aspect-[16/9] w-full rounded-none"
                  />
                  <div className="flex flex-1 flex-col items-center p-5 text-center">
                    <h3 className="text-xl font-semibold text-foreground">{a.title}</h3>
                    <div className="mt-auto flex w-full flex-col items-center gap-1 pt-4">
                      {session && a.roles.includes(session.role) ? (
                        <Link href={homeFor(session.role)} className="btn-primary h-12 w-full sm:w-auto sm:min-w-[13rem]">
                          Go to my dashboard
                        </Link>
                      ) : (
                        <Link href={a.primary.href} className="btn-outline h-12 w-full sm:w-auto sm:min-w-[13rem]">
                          {a.primary.label}
                        </Link>
                      )}
                      {a.secondary && !session ? (
                        <Link
                          href={a.secondary.href}
                          className="inline-flex min-h-[3rem] items-center rounded px-2 text-base font-medium text-brand-700 underline underline-offset-4 hover:no-underline"
                        >
                          {a.secondary.label}
                        </Link>
                      ) : (
                        <span aria-hidden="true" className="hidden min-h-[3rem] md:block" />
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <WaveDivider from="--surface" to="--background" flip />

        {/* -------------------------------------------------------------- */}
        {/* Browse centres by region                                        */}
        {/* -------------------------------------------------------------- */}
        <section id="regions" aria-labelledby="regions-heading">
          <div className={SECTION}>
            <SectionHeading
              id="regions-heading"
              title="Browse centres by region"
            />

            <ol aria-label="Regions" className={`${SECTION_BODY} grid auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5`}>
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
        <WaveDivider from="--background" to="--surface" />

        {/* -------------------------------------------------------------- */}
        {/* Advice and articles: three featured, link to all                */}
        {/* -------------------------------------------------------------- */}
        <section id="articles" aria-labelledby="articles-heading" className="bg-surface">
          <div className={SECTION}>
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
              <SectionHeading id="articles-heading" title="Advice and articles" />
              <Link href="/articles" className="inline-flex items-center gap-1.5 text-base font-semibold text-brand-700 hover:underline">
                All articles
                <ArrowRight className="h-5 w-5 text-gold-600" aria-hidden="true" />
              </Link>
            </div>
            <ul className={`${SECTION_BODY} grid gap-5 md:grid-cols-3`}>
              {FEATURED_ARTICLES.map((a) => (
                <ArticleCard key={a.slug} article={a} />
              ))}
            </ul>
          </div>
        </section>
        <WaveDivider from="--surface" to="--background" flip />

        {/* -------------------------------------------------------------- */}
        {/* Find us                                                         */}
        {/* -------------------------------------------------------------- */}
        <FindUs />
      </main>

      <PublicFooter />
    </div>
  );
}
