import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  ClipboardCheck,
  Flag,
  HandHeart,
  Home,
  Landmark,
  MapPin,
  Megaphone,
  Phone,
  Scale,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { agencyPageTitle } from "@/components/brand/brand";
import { SITE_CONTENT } from "@/components/brand/site-content";
import { TINT } from "@/components/landing/IconCard";
import { PageIntro } from "@/components/landing/PageIntro";
import { MINISTER_PHOTOS, PHOTOS } from "@/components/landing/photos";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import {
  CARD_HOVER_GREEN,
  CARD_TITLE,
  ICON,
  ICON_TILE,
  SECTION,
  SECTION_BODY,
  SectionHeading,
} from "@/components/landing/Section";
import { buttonVariants } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { WaveDivider } from "@/components/ui/WaveDivider";
import { cn } from "@/lib/cn";
import { getConfigNumber } from "@/lib/config";
import { fmtMoney } from "@/lib/format";
import { telHref, whatsAppHref } from "@/lib/phone";
import { getService, type Fact, type ServiceDetail, type ServiceSlug, type ServiceValues } from "@/lib/services";
import { getSubsidyTerms } from "@/lib/subsidy-server";

export const metadata: Metadata = { title: { absolute: agencyPageTitle("Our services") } };

// Subsidy amounts and licence fees are read from live config, as on /services/[slug].
export const dynamic = "force-dynamic";

/*
 * Every public service of the CPA:
 *   1. Services you apply for: a card each, with Learn more (/services/[slug])
 *      and Apply (the service's own application route, from src/lib/services).
 *   2. Public tools that need no application.
 *   3. The agency's other functions (SITE_CONTENT.about.functions), via Contact us.
 */

type IconType = React.ComponentType<{ className?: string }>;

const { mhsss: HOTLINE, cpa: CPA_HOTLINE, whatsapp: WHATSAPP } = SITE_CONTENT.contact.hotlines;

async function liveValues(): Promise<ServiceValues> {
  const [terms, day, night, home] = await Promise.all([
    getSubsidyTerms(),
    getConfigNumber("FEE", "LICENCE_FEE_DAY_CARE"),
    getConfigNumber("FEE", "LICENCE_FEE_NIGHT_CARE"),
    getConfigNumber("FEE", "LICENCE_FEE_HOME_BASED"),
  ]);
  return {
    subsidyPerChild: terms.perChild,
    subsidyMonths: terms.months,
    licenceFees: { DAY_CARE: day, NIGHT_CARE: night, HOME_BASED: home },
  };
}

/** Key facts for a card: the licence fee range, then the first facts block of the detail page. */
function keyFacts(service: ServiceDetail, values: ServiceValues): Fact[] {
  const facts = service.sections[0].blocks.find((b) => b.kind === "facts");
  const items = facts?.kind === "facts" ? facts.items : [];
  if (service.slug !== "day-care-licence") return items.slice(0, 3);
  const fees = Object.values(values.licenceFees);
  const [min, max] = [Math.min(...fees), Math.max(...fees)];
  const fee = min === max ? fmtMoney(min) : `${fmtMoney(min)} to ${fmtMoney(max)}`;
  return [{ label: "Annual fee", value: fee }, ...items].slice(0, 3);
}

const BUTTON_ROW = "mt-auto grid grid-cols-1 gap-3 pt-6 sm:grid-cols-2";
const LEARN = cn(buttonVariants({ variant: "secondary" }), "w-full");
const APPLY = cn(buttonVariants({ variant: "primary" }), "w-full sm:order-last");
const NOTE = "mt-4 text-sm text-muted";

function FactList({ items }: { items: { label: string; value: React.ReactNode }[] }) {
  return (
    <dl className="mt-5 divide-y divide-line border-y border-line">
      {items.map((f) => (
        <div key={f.label} className="grid grid-cols-1 gap-x-4 gap-y-0.5 py-2.5 sm:grid-cols-[8.5rem_minmax(0,1fr)]">
          <dt className="text-sm font-medium text-muted sm:pt-0.5">{f.label}</dt>
          <dd className="text-base font-semibold leading-snug text-foreground">{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function WhoFor({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-4 flex items-start gap-2 text-base leading-snug text-foreground">
      <Users className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
      <span>
        <span className="font-semibold">Who it&rsquo;s for: </span>
        {children}
      </span>
    </p>
  );
}

function ServiceCard({ service, values }: { service: ServiceDetail; values: ServiceValues }) {
  const id = `svc-${service.slug}`;
  return (
    <li className="flex h-full flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
      <Photo
        photo={PHOTOS[service.photo]}
        sizes="(min-width: 1280px) 600px, (min-width: 768px) 50vw, 100vw"
        className="aspect-[16/7] w-full rounded-none"
      />
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h3 id={id} className={cn(CARD_TITLE, "text-xl")}>
          {service.title}
        </h3>
        <p className="mt-1 text-base leading-snug text-muted">{service.lead}</p>
        <FactList items={keyFacts(service, values)} />
        <WhoFor>{service.eligibility[0]}</WhoFor>
        {service.illustrative && <p className={NOTE}>Demonstration rules, to be confirmed by the CPA.</p>}
        {service.eligibilityToConfirm && <p className={NOTE}>Full eligibility rules to be confirmed by the CPA.</p>}
        <div className={BUTTON_ROW}>
          <Link href={service.primary.href} className={APPLY} aria-describedby={id}>
            {service.slug === "childcare-subsidy" ? "Apply" : service.primary.label}
            <ArrowRight aria-hidden="true" />
          </Link>
          <Link href={`/services/${service.slug}`} className={LEARN} aria-describedby={id}>
            Learn more
          </Link>
        </div>
      </div>
    </li>
  );
}

/** Report a concern: the only card in its group, so it runs the full width on large screens. */
function ReportCard() {
  const phone = "tabular underline-offset-4 hover:underline";
  return (
    <div className="grid grid-cols-1 overflow-hidden rounded-xl border border-line bg-surface shadow-xs lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="flex flex-col border-b border-line bg-danger-50 p-5 sm:p-6 lg:border-b-0 lg:border-r">
        <span aria-hidden="true" className={cn(ICON_TILE, "h-14 w-14 bg-danger-600 text-paper")}>
          <Flag className="h-7 w-7" />
        </span>
        <h3 id="svc-report" className={cn(CARD_TITLE, "mt-4 text-xl")}>
          Report a concern
        </h3>
        <p className="mt-1 text-base leading-snug text-foreground">
          Anyone can report, and you don&rsquo;t need proof. A child can also call to report abuse themselves.
        </p>
      </div>
      <div className="flex flex-col p-5 sm:p-6">
        <FactList
          items={[
            {
              label: "24-hour hotline",
              value: (
                <a href={telHref(HOTLINE)} className={phone}>
                  {HOTLINE}
                </a>
              ),
            },
            {
              label: "CPA hotline",
              value: (
                <a href={telHref(CPA_HOTLINE)} className={phone}>
                  {CPA_HOTLINE}
                </a>
              ),
            },
            {
              label: "WhatsApp",
              value: (
                <a href={whatsAppHref(WHATSAPP)} className={phone}>
                  {WHATSAPP}
                </a>
              ),
            },
          ]}
        />
        <WhoFor>Children under 18 who are being abused, neglected or abandoned, or are at risk of it.</WhoFor>
        <div className={BUTTON_ROW}>
          <Link
            href="/public/report-concern"
            className={cn(buttonVariants({ variant: "danger" }), "w-full sm:order-last")}
            aria-describedby="svc-report"
          >
            Report
            <ArrowRight aria-hidden="true" />
          </Link>
          <Link href="/public/report-concern#before-heading" className={LEARN} aria-describedby="svc-report">
            Learn more
          </Link>
        </div>
      </div>
    </div>
  );
}

type Tool = { icon: IconType; title: string; line: string; href: string };

const TOOLS: Tool[] = [
  { icon: Search, title: "Find a licensed day care", line: "Search centres by name, area or region.", href: "/search" },
  { icon: BadgeCheck, title: "Check a centre's licence", line: "See if a centre's licence is current.", href: "/search" },
  { icon: MapPin, title: "Browse centres by region", line: "Centres in each of the 10 regions.", href: "/#regions" },
  {
    icon: ClipboardCheck,
    title: "What to look for in a safe day care",
    line: "A checklist for your visit.",
    href: "/articles/safe-day-care-checklist",
  },
  { icon: ClipboardCheck, title: "Track my application", line: "See where your application is.", href: "/adoption/track" },
];

type Other = { icon: IconType; title: string; line: string };

/** From the agency's key functions (SITE_CONTENT.about.functions). */
const OTHER: Other[] = [
  { icon: Home, title: "State care for children", line: "State Care Centres for vulnerable children." },
  { icon: ShieldCheck, title: "Standards in children's homes", line: "Operational Standards in homes and orphanages." },
  { icon: HandHeart, title: "Support for families", line: "Psychosocial support for vulnerable families." },
  { icon: Users, title: "Reuniting families", line: "Helping children return home safely." },
  { icon: Scale, title: "Family Court services", line: "Custody, contact, guardianship and maintenance." },
  { icon: Megaphone, title: "Public awareness", line: "Programmes on children's well-being." },
];

const SMALL_TILE = "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg";

/** Alternate section backgrounds, with a wave between them. */
const BG = ["--background", "--surface"] as const;

function Band({
  id,
  index,
  title,
  children,
}: {
  id: string;
  index: number;
  title: string;
  children: React.ReactNode;
}) {
  const bg = BG[index % 2];
  const prev = BG[(index + 1) % 2];
  return (
    <div className="flex flex-col">
      {index > 0 && <WaveDivider from={prev} to={bg} flip={index % 2 === 0} />}
      <section
        id={id}
        aria-labelledby={`${id}-heading`}
        className="scroll-mt-6"
        style={{ backgroundColor: `rgb(var(${bg}))` }}
      >
        <div className={SECTION}>
          <SectionHeading id={`${id}-heading`} title={title} />
          <div className={SECTION_BODY}>{children}</div>
        </div>
      </section>
    </div>
  );
}

const CARD_GRID = "grid grid-cols-1 gap-6 md:grid-cols-2";

export default async function ServicesPage() {
  const values = await liveValues();
  const svc = (slug: ServiceSlug) => getService(slug, values);
  const bands: { id: string; title: string; body: React.ReactNode }[] = [
    {
      id: "childcare",
      title: "Childcare",
      body: (
        <ul className={CARD_GRID}>
          <ServiceCard service={svc("childcare-subsidy")} values={values} />
          <ServiceCard service={svc("day-care-licence")} values={values} />
        </ul>
      ),
    },
    {
      id: "adoption",
      title: "Adoption and foster care",
      body: (
        <ul className={CARD_GRID}>
          <ServiceCard service={svc("adoption")} values={values} />
          <ServiceCard service={svc("foster-care")} values={values} />
        </ul>
      ),
    },
    {
      id: "tools",
      title: "Public tools",
      body: (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map(({ icon: Icon, title, line, href }) => (
            <li key={title}>
              <Link
                href={href}
                className={cn(
                  "group flex h-full items-center gap-3 rounded-lg border border-line bg-surface p-3 pr-4 transition-[border-color,box-shadow] duration-150 motion-reduce:transition-none",
                  CARD_HOVER_GREEN
                )}
              >
                <span aria-hidden="true" className={cn(SMALL_TILE, TINT.green)}>
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-semibold leading-snug text-foreground">{title}</span>
                  <span className="block text-sm leading-snug text-muted">{line}</span>
                </span>
                <ArrowRight
                  className="h-5 w-5 shrink-0 text-gold-600 transition-transform duration-150 group-hover:translate-x-1 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      ),
    },
    {
      id: "other",
      title: "Other CPA services",
      body: (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {OTHER.map(({ icon: Icon, title, line }) => (
            <li key={title} className="flex h-full items-start gap-3 rounded-lg border border-line bg-surface p-3 pr-4">
              <span aria-hidden="true" className={cn(SMALL_TILE, TINT.green)}>
                <Icon className="h-5 w-5" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col">
                <h3 className="text-base font-semibold leading-snug text-foreground">{title}</h3>
                <p className="text-sm leading-snug text-muted">{line}</p>
                <Link
                  href="/contact"
                  className="mt-1 inline-flex min-h-[2.75rem] items-center gap-1.5 self-start rounded text-base font-semibold text-brand-700 underline-offset-4 hover:underline"
                >
                  Contact us
                  <span className="sr-only"> about {title.toLowerCase()}</span>
                  <ArrowRight className="h-4 w-4 text-gold-600" aria-hidden="true" />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      ),
    },
    { id: "protection", title: "Child protection", body: <ReportCard /> },
  ];

  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <PublicHeader />
      <main id="main-content" className="flex flex-1 flex-col">
        <PageIntro
          id="services-heading"
          title="Our services"
          line="How the Childcare and Protection Agency helps children and families in Guyana."
          photo={MINISTER_PHOTOS[1]}
        />

        {bands.map((b, i) => (
          <Band key={b.id} id={b.id} index={i} title={b.title}>
            {b.body}
          </Band>
        ))}

        {/* Closing strip */}
        <WaveDivider from={BG[(bands.length - 1) % 2]} to="--gold-50" />
        <section aria-labelledby="help-heading" className="bg-gold-50">
          <div className={`${SECTION} flex flex-col gap-6 md:flex-row md:items-center md:justify-between`}>
            <div className="flex items-center gap-4">
              <span aria-hidden="true" className={cn(ICON_TILE, TINT.orange)}>
                <Landmark className={ICON} />
              </span>
              <div className="min-w-0">
                <h2 id="help-heading" className="text-xl font-semibold leading-snug text-foreground">
                  Not sure where to start?
                </h2>
                <p className="mt-1 text-base text-muted">Call {HOTLINE} (24 hours) or contact us.</p>
              </div>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <a href={`tel:${HOTLINE}`} className="btn-primary h-12 px-6">
                <Phone className="h-5 w-5" aria-hidden="true" />
                Call {HOTLINE}
              </a>
              <Link href="/contact" className="btn-outline h-12 px-6">
                Contact us
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
