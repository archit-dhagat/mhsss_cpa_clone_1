import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Building2, Flag, HandCoins, HeartHandshake, Search, Users } from "lucide-react";
import { BRAND, agencyPageTitle } from "@/components/brand/brand";
import { SITE_CONTENT, confirmed } from "@/components/brand/site-content";
import { PageIntro } from "@/components/landing/PageIntro";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import { PHOTOS } from "@/components/landing/photos";
import { ToBeConfirmed } from "@/components/landing/ToBeConfirmed";
import { InfoTip } from "@/components/ui/InfoTip";

export const metadata: Metadata = { title: { absolute: agencyPageTitle("About us") } };

/*
 * The agency's mandate and history come only from SITE_CONTENT.about and show
 * "To be confirmed by the CPA" until supplied. "What we do" uses only the
 * descriptions already used elsewhere in the portal.
 */

const CARD_HOVER =
  "ring-1 ring-transparent hover:border-primary hover:ring-primary focus-within:border-primary focus-within:ring-primary";

const SERVICES: {
  icon: typeof Search;
  tint: string;
  title: string;
  info: string;
  href?: string;
}[] = [
  {
    icon: Building2,
    tint: "bg-gold-50 text-gold-700",
    title: "Licensing day care centres",
    info: "For day care centres, night care centres and home-based services that are applying for a licence or renewing one.",
    href: "/register?as=APPLICANT",
  },
  {
    icon: Search,
    tint: "bg-brand-50 text-brand-700",
    title: "Find a licensed day care",
    info: "Search by centre name, town or village, or choose a region.",
    href: "/search",
  },
  {
    icon: HandCoins,
    tint: "bg-gold-50 text-gold-700",
    title: "Childcare subsidy",
    info: "Apply for the childcare subsidy and see how your application is going.",
    href: "/register?as=PARENT",
  },
  {
    icon: HeartHandshake,
    tint: "bg-brand-50 text-brand-700",
    title: "Adoption and foster care",
    info: "Register your interest in adopting a child or becoming a foster parent.",
    href: "/adoption",
  },
  {
    icon: Users,
    tint: "bg-gold-50 text-gold-700",
    title: "Day and night care referrals",
    info: "CPA officers refer children to licensed day and night care centres through the staff console.",
  },
  {
    icon: Flag,
    tint: "bg-brand-50 text-brand-700",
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

        <section aria-labelledby="mandate-heading" className="mx-auto w-full max-w-page px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
            <div>
              <h2 id="mandate-heading" className="text-display-sm">
                Our mandate
              </h2>
              {mandate ? (
                <p className="mt-5 max-w-prose whitespace-pre-line text-lg leading-relaxed text-foreground">{mandate}</p>
              ) : (
                <ToBeConfirmed className="mt-5" />
              )}
            </div>
            <div>
              <h2 id="history-heading" className="text-display-sm">
                Our history
              </h2>
              {history ? (
                <p className="mt-5 max-w-prose whitespace-pre-line text-lg leading-relaxed text-foreground">{history}</p>
              ) : (
                <ToBeConfirmed className="mt-5" />
              )}
            </div>
          </div>
        </section>

        <section aria-labelledby="services-heading" className="bg-surface">
          <div className="mx-auto w-full max-w-page px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
            <h2 id="services-heading" className="text-display-sm">
              What we do
            </h2>
            <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {SERVICES.map(({ icon: Icon, tint, title, info, href }) => (
                <li
                  key={title}
                  className={`relative flex min-h-[5.25rem] items-center gap-4 rounded-xl border border-line bg-background px-4 py-4 shadow-xs transition-[border-color,box-shadow] duration-150 motion-reduce:transition-none ${
                    href ? CARD_HOVER : ""
                  }`}
                >
                  <span aria-hidden="true" className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg ${tint}`}>
                    <Icon className="h-6 w-6" />
                  </span>
                  <span className="min-w-0 flex-1 text-lg font-semibold leading-snug text-foreground">
                    {href ? (
                      <Link href={href} className="rounded outline-none after:absolute after:inset-0 after:rounded-xl">
                        {title}
                      </Link>
                    ) : (
                      title
                    )}
                  </span>
                  {/* Above the stretched link so the "i" stays clickable. */}
                  <InfoTip label={`About: ${title}`} align="end" className="relative z-[1]">
                    {info}
                  </InfoTip>
                  {href ? (
                    <ArrowRight className="h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
                  ) : (
                    <span className="w-5 shrink-0" aria-hidden="true" />
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="more-heading" className="mx-auto w-full max-w-page px-4 py-12 sm:px-6 lg:px-8">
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
