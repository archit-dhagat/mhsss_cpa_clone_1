import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  ClipboardCheck,
  Flag,
  HandCoins,
  HandHeart,
  HeartHandshake,
  Home,
  House,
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
import { IconCard, TINT } from "@/components/landing/IconCard";
import { PageIntro } from "@/components/landing/PageIntro";
import { PHOTOS } from "@/components/landing/photos";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import {
  CARD_HOVER_GREEN,
  CARD_HOVER_ORANGE,
  CARD_HOVER_RED,
  CARD_TITLE,
  ICON,
  ICON_TILE,
  SECTION,
  SECTION_BODY,
  SectionHeading,
} from "@/components/landing/Section";
import { WaveDivider } from "@/components/ui/WaveDivider";
import { cn } from "@/lib/cn";

export const metadata: Metadata = { title: { absolute: agencyPageTitle("Our services") } };

/*
 * Every public service of the CPA. Online services link straight to the
 * portal; the others come from the agency's key functions
 * (SITE_CONTENT.about.functions) and point to Contact us.
 */

type IconType = React.ComponentType<{ className?: string }>;
type Tint = "green" | "orange" | "red";

const HOVER: Record<Tint, string> = { green: CARD_HOVER_GREEN, orange: CARD_HOVER_ORANGE, red: CARD_HOVER_RED };

type Service = {
  icon: IconType;
  tint: Tint;
  title: string;
  line: string;
  /** Online services: the whole card links here. Others link to Contact us. */
  href?: string;
};

type Group = { id: string; title: string; services: Service[] };

const { mhsss: HOTLINE, cpa: CPA_HOTLINE } = SITE_CONTENT.contact.hotlines;

const GROUPS: Group[] = [
  {
    id: "protection",
    title: "Child protection",
    services: [
      {
        icon: Flag,
        tint: "red",
        title: "Report a concern",
        line: `Online, or call ${HOTLINE} (24 hours) or ${CPA_HOTLINE}.`,
        href: "/public/report-concern",
      },
      {
        icon: Home,
        tint: "green",
        title: "State care for children",
        line: "State Care Centres for vulnerable children.",
      },
      {
        icon: ShieldCheck,
        tint: "green",
        title: "Standards in children's homes",
        line: "Operational Standards in homes and orphanages.",
      },
    ],
  },
  {
    id: "childcare",
    title: "Childcare",
    services: [
      {
        icon: Search,
        tint: "green",
        title: "Find a licensed day care",
        line: "Search centres by name, area or region.",
        href: "/search",
      },
      {
        icon: BadgeCheck,
        tint: "green",
        title: "Check a centre's licence",
        line: "See if a centre's licence is current.",
        href: "/search",
      },
      {
        icon: HandCoins,
        tint: "orange",
        title: "Childcare subsidy",
        line: "Apply for help with day care fees.",
        href: "/login?role=PARENT&next=/parent/subsidy",
      },
      {
        icon: Building2,
        tint: "green",
        title: "Licence a day care centre",
        line: "Apply for or renew a centre licence.",
        href: "/register?as=APPLICANT&next=/applicant/apply",
      },
      {
        icon: ClipboardCheck,
        tint: "green",
        title: "What to look for in a safe day care",
        line: "A checklist for your visit.",
        href: "/childcare/safe-day-care",
      },
      {
        icon: MapPin,
        tint: "green",
        title: "Browse centres by region",
        line: "Centres in each of the 10 regions.",
        href: "/#regions",
      },
    ],
  },
  {
    id: "adoption",
    title: "Adoption and foster care",
    services: [
      {
        icon: HeartHandshake,
        tint: "orange",
        title: "Adopt a child",
        line: "Start an application to adopt.",
        href: "/adoption#adopt",
      },
      {
        icon: House,
        tint: "orange",
        title: "Become a foster parent",
        line: "Give a child a safe home for a time.",
        href: "/adoption#foster",
      },
      {
        icon: ClipboardCheck,
        tint: "orange",
        title: "Track my application",
        line: "See where your application is.",
        href: "/adoption/track",
      },
    ],
  },
  {
    id: "family",
    title: "Family support",
    services: [
      {
        icon: HandHeart,
        tint: "green",
        title: "Support for families",
        line: "Psychosocial support for vulnerable families.",
      },
      {
        icon: Users,
        tint: "green",
        title: "Reuniting families",
        line: "Helping children return home safely.",
      },
      {
        icon: Scale,
        tint: "orange",
        title: "Family Court services",
        line: "Custody, contact, guardianship and maintenance.",
      },
      {
        icon: Megaphone,
        tint: "orange",
        title: "Public awareness",
        line: "Programmes on children's well-being.",
      },
    ],
  },
];

/** Online services, for the quick row at the top. Duplicate links are shown once. */
const ONLINE = GROUPS.flatMap((g) => g.services).filter(
  (s, i, all): s is Service & { href: string } =>
    !!s.href && all.findIndex((x) => x.href === s.href) === i
);

/** Alternate section backgrounds, with a wave between them. */
const BG = ["--background", "--surface"] as const;

function ServiceCard({ service }: { service: Service }) {
  const { icon: Icon, tint, title, line, href } = service;
  const online = !!href;
  return (
    <li
      className={cn(
        "group relative flex h-full flex-col rounded-xl border border-line bg-surface p-5 shadow-xs sm:p-6",
        online && "transition-[border-color,box-shadow] duration-150 hover:shadow-md motion-reduce:transition-none",
        online && HOVER[tint]
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span aria-hidden="true" className={cn(ICON_TILE, TINT[tint])}>
          <Icon className={ICON} />
        </span>
        {online && (
          <span className="rounded-full border border-brand-200 bg-brand-50 px-2.5 py-0.5 text-sm font-semibold text-brand-800">
            Online
          </span>
        )}
      </div>
      <h3 className={cn(CARD_TITLE, "mt-4 [text-wrap:balance]")}>
        {online ? (
          <Link href={href} className="rounded outline-none after:absolute after:inset-0 after:rounded-xl">
            {title}
          </Link>
        ) : (
          title
        )}
      </h3>
      <p className="mt-1 text-base leading-snug text-muted">{line}</p>
      <div className="mt-auto pt-2">
        {online ? (
          <span
            aria-hidden="true"
            className="inline-flex min-h-[3rem] items-center gap-1.5 text-base font-semibold text-brand-700"
          >
            Start
            <ArrowRight className="h-5 w-5 text-gold-600 transition-transform duration-150 group-focus-within:translate-x-1 group-hover:translate-x-1 motion-reduce:transition-none" />
          </span>
        ) : (
          <Link
            href="/contact"
            className="inline-flex min-h-[3rem] items-center gap-1.5 rounded text-base font-semibold text-brand-700 underline-offset-4 hover:underline"
          >
            Contact us
            <span className="sr-only"> about {title.toLowerCase()}</span>
            <ArrowRight className="h-5 w-5 text-gold-600" aria-hidden="true" />
          </Link>
        )}
      </div>
    </li>
  );
}

export default function ServicesPage() {
  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <PublicHeader />
      <main id="main-content" className="flex flex-1 flex-col">
        <PageIntro
          id="services-heading"
          title="Our services"
          line="How the Childcare and Protection Agency helps children and families in Guyana."
          photo={PHOTOS.boyWithPainting}
        />

        {/* Quick row: every online service, title only. */}
        <section aria-labelledby="online-heading">
          <div className={SECTION}>
            <SectionHeading id="online-heading" title="Go straight to" />
            <ul className={`${SECTION_BODY} grid auto-rows-fr grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3`}>
              {ONLINE.map((s) => (
                <IconCard
                  key={s.title}
                  icon={s.icon}
                  tint={s.tint}
                  title={<span className="block [text-wrap:balance]">{s.title}</span>}
                  href={s.href}
                  hover={HOVER[s.tint]}
                  className="min-h-[4.75rem] gap-3 px-4 py-3"
                />
              ))}
            </ul>
          </div>
        </section>

        {GROUPS.map((group, i) => {
          const bg = BG[(i + 1) % 2];
          const prev = BG[i % 2];
          return (
            <div key={group.id} className="flex flex-col">
              <WaveDivider from={prev} to={bg} flip={i % 2 === 1} />
              <section
                id={group.id}
                aria-labelledby={`${group.id}-heading`}
                className="scroll-mt-6"
                style={{ backgroundColor: `rgb(var(${bg}))` }}
              >
                <div className={SECTION}>
                  <SectionHeading id={`${group.id}-heading`} title={group.title} />
                  <ul
                    className={cn(
                      SECTION_BODY,
                      "grid grid-cols-1 gap-4 md:grid-cols-2",
                      group.services.length === 4 ? "xl:grid-cols-4" : "lg:grid-cols-3"
                    )}
                  >
                    {group.services.map((s) => (
                      <ServiceCard key={s.title} service={s} />
                    ))}
                  </ul>
                </div>
              </section>
            </div>
          );
        })}

        {/* Closing strip */}
        <WaveDivider from={BG[GROUPS.length % 2]} to="--gold-50" />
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
