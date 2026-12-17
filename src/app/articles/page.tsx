import type { Metadata } from "next";
import { agencyPageTitle } from "@/components/brand/brand";
import { ArticleCard } from "@/components/articles/ArticleCard";
import { PageIntro } from "@/components/landing/PageIntro";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import { SECTION_BODY, SectionHeading, CONTAINER } from "@/components/landing/Section";
import { ARTICLES, CATEGORIES } from "@/content/articles";

export const metadata: Metadata = { title: { absolute: agencyPageTitle("Articles") } };
// The public header reads the session.
export const dynamic = "force-dynamic";

const slugId = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");

export default function ArticlesPage() {
  const groups = CATEGORIES.map((c) => ({ category: c, items: ARTICLES.filter((a) => a.category === c) })).filter(
    (g) => g.items.length > 0
  );

  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <PublicHeader />
      <main id="main-content" className="flex flex-1 flex-col">
        <PageIntro id="articles-heading" title="Articles" />

        <div className={`${CONTAINER} flex flex-col gap-12 pb-12 pt-4 lg:gap-16 lg:pb-16`}>
          {groups.map(({ category, items }) => {
            const id = `cat-${slugId(category)}`;
            return (
              <section key={category} aria-labelledby={id}>
                <SectionHeading id={id} title={category} />
                <ul className={`${SECTION_BODY} grid grid-cols-1 gap-4 md:auto-rows-fr md:grid-cols-2 lg:grid-cols-3`}>
                  {items.map((a) => (
                    <ArticleCard key={a.slug} article={a} showCategory={false} />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
