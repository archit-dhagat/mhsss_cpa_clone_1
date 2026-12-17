import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Flag, HandCoins, HeartHandshake, Search, Users } from "lucide-react";
import { BRAND, agencyPageTitle } from "@/components/brand/brand";
import { SITE_CONTENT, confirmed } from "@/components/brand/site-content";
import { PageIntro } from "@/components/landing/PageIntro";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import { CARD_HOVER_GREEN, SECTION, SECTION_BODY, SectionHeading } from "@/components/landing/Section";
import { PHOTOS } from "@/components/landing/photos";
import { ToBeConfirmed } from "@/components/landing/ToBeConfirmed";
import { InfoTip } from "@/components/ui/InfoTip";
import { IconCard } from "@/components/landing/IconCard";

export const metadata: Metadata = { title: { absolute: agencyPageTitle("About us") } };

/*
 * The agency's mandate and history come only from SITE_CONTENT.about and show
 * "To be confirmed by the CPA" until supplied. "What we do" uses only the
 * descriptions already used elsewhere in the portal.
 */

const SERVICES: {
  icon: typeof Search;
  tint: "green" | "orange";
  title: string;
  info: string;
  href?: string;
}[] = [
  {
    icon: Building2,
    tint: "orange",
    title: "Licensing day care centres",
    info: "For day care centres, night care centres and home-based services that are applying for a licence or renewing one.",
    href: "/register?as=APPLICANT",
  },
  {
    icon: Search,
    tint: "green",
    title: "Find a licensed day care",
    info: "Search by centre name, town or village, or choose a region.",
    href: "/search",
  },
  {
    icon: HandCoins,
    tint: "orange",
    title: "Childcare subsidy",
    info: "Apply for the childcare subsidy and see how your application is going.",
    href: "/register?as=PARENT",
  },
  {
    icon: HeartHandshake,
    tint: "green",
    title: "Adoption and foster care",
    info: "Register your interest in adopting a child or becoming a foster parent.",
    href: "/adoption",
  },
  {
    icon: Users,
    tint: "orange",
    title: "Day and night care referrals",
    info: "CPA officers refer children to licensed day and night care centres through the staff console.",
  },
  {
    icon: Flag,
    tint: "green",
    title: "Child protection",
    info: "Report a concern about a child or a centre.",
    href: "/public/report-concern",
  },
];

export default function AboutPage() {
  const mandate = confirmed(SITE_CONTENT.about.mandate);
  const history = confirmed(SITE_CONTENT.about.history);

  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <PublicHeader />
      <main id="main-content" className="flex flex-1 flex-col">
        <PageIntro id="about-heading" title="About us" line={`${BRAND.agency} · ${BRAND.ministry}`} photo={PHOTOS.earlyChildhood} />

        <section aria-labelledby="mandate-heading" className={SECTION}>
          <div className="grid grid-cols-1 gap-x-10 gap-y-12 lg:grid-cols-2">
            <div>
              <SectionHeading id="mandate-heading" title="Our mandate" />
              {mandate ? (
                <p className="mt-8 max-w-prose whitespace-pre-line text-lg leading-relaxed text-foreground">{mandate}</p>
              ) : (
                <ToBeConfirmed className={SECTION_BODY} />
              )}
            </div>
            <div>
              <SectionHeading id="history-heading" title="Our history" />
              {history ? (
                <p className="mt-8 max-w-prose whitespace-pre-line text-lg leading-relaxed text-foreground">{history}</p>
              ) : (
                <ToBeConfirmed className={SECTION_BODY} />
              )}
            </div>
          </div>
        </section>

        <section aria-labelledby="services-heading" className="bg-surface">
          <div className={SECTION}>
            <SectionHeading id="services-heading" title="What we do" />
            <ul className={`${SECTION_BODY} grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3`}>
              {SERVICES.map(({ icon, tint, title, info, href }) => (
                <IconCard
                  key={title}
                  icon={icon}
                  tint={tint}
                  title={title}
                  href={href}
                  hover={href ? CARD_HOVER_GREEN : undefined}
                  className="bg-background"
                  action={
                    <InfoTip label={`About: ${title}`} align="end">
                      {info}
                    </InfoTip>
                  }
                />
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="more-heading" className={SECTION}>
          <h2 id="more-heading" className="sr-only">
            More
          </h2>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/contact" className="btn-primary h-12">
              Contact us
            </Link>
            <Link href="/news" className="btn-outline h-12">
              News
            </Link>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
