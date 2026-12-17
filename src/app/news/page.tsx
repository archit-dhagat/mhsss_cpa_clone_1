import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Newspaper } from "lucide-react";
import { agencyPageTitle } from "@/components/brand/brand";
import { SITE_CONTENT, confirmed } from "@/components/brand/site-content";
import { PageIntro } from "@/components/landing/PageIntro";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import { ToBeConfirmed } from "@/components/landing/ToBeConfirmed";
import { Badge } from "@/components/ui/badge";
import { InfoTip } from "@/components/ui/InfoTip";

export const metadata: Metadata = { title: { absolute: agencyPageTitle("News") } };

/* Items come from SITE_CONTENT.news. Sample items carry a "Sample" badge until the CPA replaces them. */

const CARD_HOVER =
  "ring-1 ring-transparent hover:border-primary hover:ring-primary focus-within:border-primary focus-within:ring-primary";

export default function NewsPage() {
  const items = SITE_CONTENT.news;
  const anySample = items.some((n) => n.sample);

  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <PublicHeader />
      <main id="main-content" className="flex flex-1 flex-col">
        <PageIntro id="news-heading" title="News" />

        <section aria-labelledby="latest-heading" className="mx-auto w-full max-w-page px-4 pb-12 sm:px-6 lg:px-8 lg:pb-16">
          <h2 id="latest-heading" className="flex items-center gap-1 text-display-sm">
            Latest
            {anySample && (
              <InfoTip label="About sample news" align="start">
                Items marked Sample were written for this demonstration. The CPA will replace them with its own news.
              </InfoTip>
            )}
          </h2>
          {items.length === 0 ? (
            <ToBeConfirmed className="mt-6" />
          ) : (
            <ul className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => {
                const date = confirmed(item.dateLabel);
                return (
                  <li
                    key={item.slug}
                    className={`relative flex min-h-[9rem] flex-col gap-3 rounded-xl border border-line bg-surface p-5 shadow-xs transition-[border-color,box-shadow] duration-150 motion-reduce:transition-none ${CARD_HOVER}`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                        <Newspaper className="h-5 w-5" />
                      </span>
                      {item.sample && <Badge tone="gold">Sample</Badge>}
                      {date && <span className="text-base text-muted">{date}</span>}
                    </div>
                    <h3 className="text-xl leading-snug text-foreground">
                      <Link href={`/news/${item.slug}`} className="rounded outline-none after:absolute after:inset-0 after:rounded-xl">
                        {item.title}
                      </Link>
                    </h3>
                    <ArrowRight className="mt-auto h-5 w-5 text-brand-700" aria-hidden="true" />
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
