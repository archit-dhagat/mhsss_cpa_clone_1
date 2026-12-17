import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { agencyPageTitle } from "@/components/brand/brand";
import { SITE_CONTENT, confirmed, findNewsItem } from "@/components/brand/site-content";
import { PageIntro } from "@/components/landing/PageIntro";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import { SECTION } from "@/components/landing/Section";
import { Badge } from "@/components/ui/badge";
import { InfoTip } from "@/components/ui/InfoTip";

// The public header reads the session, so this page is rendered per request
// (never a shared, pre-built copy). The slugs are still validated below.
export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return SITE_CONTENT.news.map((n) => ({ slug: n.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const item = findNewsItem(params.slug);
  if (!item) return { title: { absolute: agencyPageTitle("News") } };
  return { title: { absolute: agencyPageTitle(item.title) }, description: item.summary };
}

export default function NewsItemPage({ params }: { params: { slug: string } }) {
  const item = findNewsItem(params.slug);
  if (!item) notFound();
  const date = confirmed(item.dateLabel);

  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <PublicHeader />
      <main id="main-content" className="flex flex-1 flex-col">
        <PageIntro id="news-item-heading" title={item.title} back={{ href: "/news", label: "News" }} />
        <article aria-labelledby="news-item-heading" className={SECTION}>
          <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            {item.sample && (
              <>
                <Badge tone="gold">Sample</Badge>
                <InfoTip label="About sample news">
                  Written for this demonstration. The CPA will replace it with its own news.
                </InfoTip>
              </>
            )}
            {date && <span className="text-base text-muted">{date}</span>}
          </div>
          <div className="mt-4 space-y-4 text-lg leading-relaxed text-foreground">
            {item.body.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          {item.link && (
            <div className="mt-8">
              <Link href={item.link.href} className="btn-primary h-12">
                {item.link.label}
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
            </div>
          )}
          </div>
        </article>
      </main>
      <PublicFooter />
    </div>
  );
}
