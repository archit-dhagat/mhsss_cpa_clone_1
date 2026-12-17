import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BadgeCheck, Blocks, HeartPulse, MessagesSquare, ShieldCheck, Users } from "lucide-react";
import { agencyPageTitle } from "@/components/brand/brand";
import { ArticleBlockView } from "@/components/articles/ArticleBlocks";
import { ArticleCard } from "@/components/articles/ArticleCard";
import { PrintBrochure, type BrochureGroup } from "@/components/articles/PrintBrochure";
import { PrintChecklistButton } from "@/components/articles/PrintChecklistButton";
import { PageIntro } from "@/components/landing/PageIntro";
import { PHOTOS } from "@/components/landing/photos";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import { SECTION, SectionHeading, SECTION_BODY } from "@/components/landing/Section";
import { ToBeConfirmed } from "@/components/landing/ToBeConfirmed";
import { StickyAside } from "@/components/services/StickyAside";
import { ARTICLES, getArticle, relatedArticles, type Article } from "@/content/articles";
import { cn } from "@/lib/cn";

// The public header reads the session, so the page is rendered per request.
export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return ARTICLES.map((a) => ({ slug: a.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const article = getArticle(params.slug);
  if (!article) return { title: { absolute: agencyPageTitle("Articles") } };
  return { title: { absolute: agencyPageTitle(article.title) }, description: article.summary };
}

/* The safe day care checklist also prints as the branded A4 brochure. */
const BROCHURE_SLUG = "safe-day-care-checklist";
const BROCHURE_ICONS: Record<string, BrochureGroup["icon"]> = {
  licensed: BadgeCheck,
  premises: ShieldCheck,
  staff: Users,
  health: HeartPulse,
  learning: Blocks,
  policies: MessagesSquare,
};

function brochureGroups(article: Article): BrochureGroup[] {
  return article.sections.map((s) => ({
    id: s.id,
    title: s.heading,
    icon: BROCHURE_ICONS[s.id] ?? BadgeCheck,
    items: s.blocks.flatMap((b) => (b.kind === "checklist" ? b.items : [])),
  }));
}

const H2 = "scroll-mt-6 text-2xl font-semibold leading-snug text-foreground";
const ASIDE_H2 = "text-lg font-semibold leading-snug text-foreground";

export default function ArticlePage({ params }: { params: { slug: string } }) {
  const article = getArticle(params.slug);
  if (!article) notFound();
  const printable = article.slug === BROCHURE_SLUG;
  const related = relatedArticles(article);
  const meta = [article.category, article.audience.join(", "), `${article.readMinutes} min read`];

  return (
    <div className={cn("relative flex min-h-dvh flex-col bg-background", printable && "print:block print:min-h-0 print:bg-paper")}>
      <div className={cn(printable && "print:hidden")}>
        <PublicHeader />
      </div>
      <main id="main-content" className={cn("flex flex-1 flex-col", printable && "print:hidden")}>
        <PageIntro
          id="article-heading"
          title={article.title}
          line={article.summary}
          photo={article.photo ? PHOTOS[article.photo as keyof typeof PHOTOS] : undefined}
          back={{ href: "/articles", label: "Articles" }}
        >
          <p className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-base text-muted">
            {meta.map((m, i) => (
              <span key={m} className="inline-flex items-center gap-2">
                {i > 0 && <span aria-hidden="true">·</span>}
                <span className={i === 2 ? "tabular" : undefined}>{m}</span>
              </span>
            ))}
          </p>
        </PageIntro>

        <div
          className={cn(
            SECTION,
            "grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)] lg:grid-rows-[auto_1fr] lg:gap-x-12"
          )}
        >
          {/* In short: first on every screen. */}
          <section aria-labelledby="in-short" className="min-w-0 rounded-xl border border-brand-200 bg-brand-50 p-5 sm:p-6 lg:col-start-1 lg:row-start-1">
            <h2 id="in-short" className={ASIDE_H2}>
              In short
            </h2>
            <ul className="mt-3 space-y-2.5">
              {article.inShort.map((t) => (
                <li key={t} className="flex items-start gap-3 text-lg leading-relaxed text-foreground">
                  <span aria-hidden="true" className="mt-[0.75rem] h-1.5 w-1.5 shrink-0 rounded-full bg-brand-700" />
                  <span className="min-w-0">{t}</span>
                </li>
              ))}
            </ul>
          </section>

          <aside aria-label="On this page" className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <StickyAside>
              <div className="card flex flex-col overflow-hidden">
                <nav aria-labelledby="on-this-page" className="p-5 sm:p-6">
                  <h2 id="on-this-page" className={ASIDE_H2}>
                    On this page
                  </h2>
                  <ul className="mt-2">
                    {article.sections.map((s) => (
                      <li key={s.id}>
                        <a
                          href={`#${s.id}`}
                          className="flex min-h-[2.75rem] items-center text-base font-medium text-brand-700 underline-offset-4 hover:underline"
                        >
                          {s.heading}
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>
                {article.action && (
                  <div className="flex flex-col gap-3 border-t border-line p-5 sm:p-6">
                    <h2 className={ASIDE_H2}>{article.action.title}</h2>
                    <p className="-mt-1 text-base text-muted">{article.action.text}</p>
                    <Link href={article.action.href} className="btn-primary h-12 w-full px-6">
                      {article.action.label}
                      <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
                    </Link>
                    {printable && <PrintChecklistButton className="w-full sm:w-full" />}
                  </div>
                )}
              </div>
              <ToBeConfirmed className="mt-4 text-sm" label="Reviewed by the CPA: to be confirmed" />
            </StickyAside>
          </aside>

          <div className="flex min-w-0 flex-col gap-12 lg:col-start-1 lg:row-start-2">
            {article.sections.map((s) => (
              <section key={s.id} id={s.id} aria-labelledby={`${s.id}-heading`} className="min-w-0 scroll-mt-6">
                <h2 id={`${s.id}-heading`} className={H2}>
                  {s.heading}
                </h2>
                <div className="mt-5 flex flex-col gap-5">
                  {s.blocks.map((b, i) => (
                    <ArticleBlockView key={i} block={b} />
                  ))}
                </div>
              </section>
            ))}

            {article.sources.length > 0 && (
              <section aria-labelledby="sources" className="border-t border-line pt-6">
                <h2 id="sources" className="text-base font-semibold text-foreground">
                  Sources
                </h2>
                <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-muted">
                  {article.sources.map((src) => (
                    <li key={src.label}>
                      {src.href ? (
                        <a href={src.href} className="underline underline-offset-4 hover:no-underline" rel="noopener noreferrer" target="_blank">
                          {src.label}
                        </a>
                      ) : (
                        src.label
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>

        {related.length > 0 && (
          <section aria-labelledby="related-heading" className="bg-surface">
            <div className={SECTION}>
              <SectionHeading id="related-heading" title="Related articles" />
              <ul className={`${SECTION_BODY} grid grid-cols-1 gap-4 md:auto-rows-fr md:grid-cols-2 lg:grid-cols-3`}>
                {related.map((a) => (
                  <ArticleCard key={a.slug} article={a} />
                ))}
              </ul>
            </div>
          </section>
        )}
      </main>
      {printable && (
        <PrintBrochure
          groups={brochureGroups(article)}
          subtitle={article.summary}
          note={<>General guidance. The CPA&rsquo;s Minimum Standards set the official requirements.</>}
        />
      )}
      <div className={cn(printable && "print:hidden")}>
        <PublicFooter />
      </div>
    </div>
  );
}
