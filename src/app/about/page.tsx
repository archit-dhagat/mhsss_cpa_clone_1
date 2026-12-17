import type { Metadata } from "next";
import Link from "next/link";
import { Building2, HeartHandshake, Scale, ShieldCheck } from "lucide-react";
import { BRAND, agencyPageTitle } from "@/components/brand/brand";
import { SITE_CONTENT, confirmed } from "@/components/brand/site-content";
import { TINT } from "@/components/landing/IconCard";
import { PageIntro } from "@/components/landing/PageIntro";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import { CARD_TITLE, ICON, ICON_TILE, SECTION, SECTION_BODY, SectionHeading } from "@/components/landing/Section";
import { PHOTOS } from "@/components/landing/photos";
import { ToBeConfirmed } from "@/components/landing/ToBeConfirmed";

export const metadata: Metadata = { title: { absolute: agencyPageTitle("About us") } };

/*
 * The mandate, functions and history come only from the CPA (SITE_CONTENT.about).
 * The function wording is the agency's, verbatim; only the group titles are ours.
 */

const FUNCTION_GROUPS: {
  icon: typeof ShieldCheck;
  tint: "green" | "orange";
  title: string;
  /** Indexes into SITE_CONTENT.about.functions. */
  items: number[];
}[] = [
  { icon: ShieldCheck, tint: "green", title: "Protecting children", items: [1, 2, 6] },
  { icon: HeartHandshake, tint: "orange", title: "Families and foster care", items: [0, 3, 4] },
  { icon: Scale, tint: "orange", title: "Adoption and the courts", items: [5, 9] },
  { icon: Building2, tint: "green", title: "Childcare and public awareness", items: [8, 7] },
];

export default function AboutPage() {
  const mandate = confirmed(SITE_CONTENT.about.mandate);
  const history = confirmed(SITE_CONTENT.about.history);
  const functions = SITE_CONTENT.about.functions;
  const minister = SITE_CONTENT.minister;
  const ministerName = confirmed(minister.name);
  const ministerMessage = confirmed(minister.message);

  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <PublicHeader />
      <main id="main-content" className="flex flex-1 flex-col">
        <PageIntro
          id="about-heading"
          title="About us"
          line={mandate ?? `${BRAND.agency} · ${BRAND.ministry}`}
          photo={PHOTOS.earlyChildhood}
        />

        {functions.length > 0 && (
          <section aria-labelledby="functions-heading" className={SECTION}>
            <SectionHeading id="functions-heading" title="What the CPA does" />
            <ul className={`${SECTION_BODY} grid grid-cols-1 gap-4 lg:grid-cols-2`}>
              {FUNCTION_GROUPS.map(({ icon: Icon, tint, title, items }) => (
                <li key={title} className="h-full rounded-xl border border-line bg-surface p-5 shadow-xs sm:p-6">
                  <div className="flex items-center gap-4">
                    <span aria-hidden="true" className={`${ICON_TILE} ${TINT[tint]}`}>
                      <Icon className={ICON} />
                    </span>
                    <h3 className={CARD_TITLE}>{title}</h3>
                  </div>
                  <ul className="mt-4 space-y-2 border-t border-line pt-4 text-base leading-relaxed text-foreground">
                    {items
                      .map((i) => functions[i])
                      .filter(Boolean)
                      .map((text) => (
                        <li key={text} className="flex gap-3">
                          <span aria-hidden="true" className="mt-[0.6875rem] h-1.5 w-1.5 shrink-0 rounded-full bg-gold-600" />
                          <span className="min-w-0">{text}</span>
                        </li>
                      ))}
                  </ul>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="ministry-heading" id="ministry" className="scroll-mt-6 bg-surface">
          <div className={`${SECTION} grid grid-cols-1 gap-x-12 gap-y-12 lg:grid-cols-2`}>
            <div className="min-w-0">
              <SectionHeading id="ministry-heading" title="From the Minister" />
              {ministerMessage ? (
                <figure className={`${SECTION_BODY} border-l-[3px] border-gold-500 pl-5`}>
                  <blockquote className="max-w-[32rem] font-display text-xl leading-snug sm:text-2xl text-foreground">
                    <p className="[text-wrap:balance]">&ldquo;{ministerMessage}&rdquo;</p>
                  </blockquote>
                  <figcaption className="mt-5">
                    {ministerName && <p className="text-base font-semibold text-foreground">{ministerName}</p>}
                    <p className="text-sm text-muted">{minister.title}</p>
                  </figcaption>
                </figure>
              ) : (
                <ToBeConfirmed className={SECTION_BODY} />
              )}
            </div>
            <div className="min-w-0">
              <SectionHeading id="history-heading" title="Our history" />
              {history ? (
                <p className="mt-8 max-w-prose whitespace-pre-line text-lg leading-relaxed text-foreground">{history}</p>
              ) : (
                <ToBeConfirmed className={SECTION_BODY} />
              )}
            </div>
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
            <Link href="/articles" className="btn-outline h-12">
              Articles
            </Link>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
