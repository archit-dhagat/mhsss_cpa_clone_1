import Link from "next/link";
import { ArrowRight, Building2, HandCoins, HeartHandshake, Search } from "lucide-react";
import { getBrandAssets } from "@/components/brand/assets";
import { BRAND } from "@/components/brand/brand";
import { SITE_CONTENT, confirmed } from "@/components/brand/site-content";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import { HERO_SLIDES, MINISTER_PHOTOS, PHOTOS } from "@/components/landing/photos";
import { REGIONS } from "@/components/landing/regions";
import { InfoTip } from "@/components/ui/InfoTip";
import { Photo, type PhotoSource } from "@/components/ui/photo";
import { Slideshow } from "@/components/ui/slideshow";
import { WaveDivider } from "@/components/ui/WaveDivider";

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
  {
    href: "/adoption",
    icon: HeartHandshake,
    tint: "bg-gold-50 text-gold-700",
    hover: CARD_HOVER_ORANGE,
    title: "Adopt or foster a child",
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

export default function Landing() {
  const minister = SITE_CONTENT.minister;
  const ministerName = confirmed(minister.name);
  const { logo } = getBrandAssets();

  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <PublicHeader />

      <main id="main-content" className="flex flex-1 flex-col">
        {/* -------------------------------------------------------------- */}
        {/* Hero: agency identity card over the photograph slideshow        */}
        {/* -------------------------------------------------------------- */}
        <section aria-labelledby="hero-heading" className="relative bg-brand-50">
          <Slideshow
            slides={HERO_SLIDES}
            label="Photographs of children, families and staff"
            sizes="100vw"
            controls="overlay"
            frameClassName="h-[17.5rem] md:h-[37.5rem]"
            controlsClassName="right-3 top-3 md:top-auto md:bottom-6 md:right-6 lg:right-8"
            captionClassName="left-3 bottom-[3.25rem] md:bottom-6 md:left-6 md:max-w-[calc(100%-20rem)] lg:left-8 lg:max-w-[calc(100%-32rem)]"
          />

          {/* Wide screens: the card floats over the photograph, aligned to the page container. */}
          <div className="relative z-[1] px-4 md:pointer-events-none md:absolute md:inset-x-0 md:top-11 md:px-0">
            <div className="mx-auto w-full max-w-page md:px-6 lg:px-8">
              <div className="pointer-events-auto -mt-10 w-full overflow-hidden rounded-xl border border-line bg-surface text-foreground shadow-lg md:mt-0 md:max-w-[34rem]">
                <div className="px-5 pb-6 pt-5 sm:px-8 sm:pb-7 sm:pt-7">
                  <div className="flex items-center gap-4">
                    {logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={logo}
                        alt={BRAND.agency}
                        className="h-14 w-auto shrink-0 mix-blend-multiply dark:rounded-md dark:bg-paper dark:px-1.5 dark:py-1 dark:mix-blend-normal sm:h-[4.5rem]"
                      />
                    ) : null}
                    <p className="min-w-0 text-sm font-semibold leading-snug text-muted">
                      Government of {BRAND.country}
                      <br />
                      {BRAND.ministry}
                    </p>
                  </div>
                  <h1
                    id="hero-heading"
                    className="mt-5 font-display text-[2rem] leading-[1.1] tracking-tight text-brand-900 dark:text-foreground sm:text-[2.5rem] lg:text-5xl"
                    style={{ fontVariationSettings: '"wght" 560' }}
                  >
                    {BRAND.agency}
                  </h1>
                  <p className="mt-3 text-lg leading-relaxed text-muted">{SITE_CONTENT.agencyStrapline}</p>
                  <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                    <a href="#services" className="btn-primary h-14 px-6 text-lg font-semibold">
                      Our services
                    </a>
                    <Link href="/public/report-concern" className="btn-accent h-14 px-6 text-lg font-semibold">
                      Report a concern
                    </Link>
                  </div>
                </div>
                <a
                  href="#ministry"
                  className="group flex min-h-14 items-center justify-between gap-3 border-t border-brand-100 bg-brand-50 px-5 py-3 text-base font-semibold text-brand-800 transition-colors hover:bg-brand-100 dark:text-foreground sm:px-8"
                >
                  <span className="min-w-0">
                    {ministerName ? `From the Ministry: ${ministerName}, ${minister.title}` : "A message from the Ministry"}
                  </span>
                  <ArrowRight
                    className="h-5 w-5 shrink-0 text-gold-600 transition-transform duration-150 group-hover:translate-x-1 motion-reduce:transition-none"
                    aria-hidden="true"
                  />
                </a>
              </div>
            </div>
          </div>
        </section>

        <div className="bg-brand-50">
          {/* The ten regions, as schematic tiles */}
          <section aria-labelledby="regions-heading">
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
        <section id="services" aria-labelledby="tasks-heading" className="mx-auto w-full max-w-page px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <h2 id="tasks-heading" className="text-display-sm">
            How can we help you?
          </h2>
          <ul className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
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
        <section id="ministry" aria-labelledby="ministry-heading" className="bg-gold-50">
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
      <PublicFooter />
    </div>
  );
}
