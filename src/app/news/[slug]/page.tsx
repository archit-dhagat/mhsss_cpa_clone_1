import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ChevronLeft } from "lucide-react";
import { agencyPageTitle } from "@/components/brand/brand";
import { SITE_CONTENT, confirmed, findNewsItem } from "@/components/brand/site-content";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import { Badge } from "@/components/ui/badge";
import { InfoTip } from "@/components/ui/InfoTip";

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
      <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <Link
          href="/news"
          className="-ml-2 inline-flex min-h-[3rem] items-center gap-1 rounded-md px-2 text-base font-medium text-brand-700 hover:underline"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          News
        </Link>

        <article className="mt-4">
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
          <h1 className="mt-3 text-display-sm">{item.title}</h1>
          <div className="mt-6 space-y-4 text-lg leading-relaxed text-foreground">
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
        </article>
      </main>
      <PublicFooter />
    </div>
  );
}
