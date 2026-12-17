import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Newspaper } from "lucide-react";
import { agencyPageTitle } from "@/components/brand/brand";
import { SITE_CONTENT, confirmed } from "@/components/brand/site-content";
import { PageIntro } from "@/components/landing/PageIntro";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import { CARD_HOVER_GREEN, CARD_TITLE, ICON, ICON_TILE, SECTION, SECTION_BODY, SectionHeading } from "@/components/landing/Section";
import { ToBeConfirmed } from "@/components/landing/ToBeConfirmed";
import { Badge } from "@/components/ui/badge";
import { InfoTip } from "@/components/ui/InfoTip";

export const metadata: Metadata = { title: { absolute: agencyPageTitle("News") } };

/* Items come from SITE_CONTENT.news. Sample items carry a "Sample" badge until the CPA replaces them. */

export default function NewsPage() {
  const items = SITE_CONTENT.news;
  const anySample = items.some((n) => n.sample);

  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <PublicHeader />
      <main id="main-content" className="flex flex-1 flex-col">
        <PageIntro id="news-heading" title="News" />

        <section aria-labelledby="latest-heading" className={SECTION}>
          <SectionHeading
            id="latest-heading"
            title="Latest"
            info={
              anySample ? (
                <InfoTip label="About sample news" align="start">
                  Items marked Sample were written for this demonstration. The CPA will replace them with its own news.
                </InfoTip>
              ) : undefined
            }
          />
          {items.length === 0 ? (
            <ToBeConfirmed className={SECTION_BODY} />
          ) : (
            <ul className={`${SECTION_BODY} grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3`}>
              {items.map((item) => {
                const date = confirmed(item.dateLabel);
                return (
                  <li
                    key={item.slug}
                    className={`relative flex min-h-[9rem] flex-col gap-3 rounded-xl border border-line bg-surface p-5 shadow-xs transition-[border-color,box-shadow] duration-150 motion-reduce:transition-none ${CARD_HOVER_GREEN}`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span aria-hidden="true" className={`${ICON_TILE} bg-brand-50 text-brand-700`}>
                        <Newspaper className={ICON} />
                      </span>
                      {item.sample && <Badge tone="gold">Sample</Badge>}
                      {date && <span className="text-base text-muted">{date}</span>}
                    </div>
                    <h3 className={CARD_TITLE}>
                      <Link href={`/news/${item.slug}`} className="rounded outline-none after:absolute after:inset-0 after:rounded-xl">
                        {item.title}
                      </Link>
                    </h3>
                    <ArrowRight className="mt-auto h-5 w-5 text-gold-600" aria-hidden="true" />
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
