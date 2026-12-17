import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { articleHref, type Article } from "@/content/articles";
import { CARD_HOVER_GREEN, CARD_TITLE } from "@/components/landing/Section";

/** Article card for the index and Related articles: tag, title, summary, read time. The whole card is the link. */
export function ArticleCard({ article, showCategory = true }: { article: Article; showCategory?: boolean }) {
  return (
    <li
      className={`relative flex h-full flex-col rounded-xl border border-line bg-surface p-5 shadow-xs transition-[border-color,box-shadow] duration-150 motion-reduce:transition-none sm:p-6 ${CARD_HOVER_GREEN}`}
    >
      {showCategory && <p className="mb-2 text-sm font-semibold text-brand-700">{article.category}</p>}
      <h3 className={CARD_TITLE}>
        <Link href={articleHref(article.slug)} className="rounded outline-none after:absolute after:inset-0 after:rounded-xl">
          {article.title}
        </Link>
      </h3>
      <p className="mt-2 text-base leading-relaxed text-muted">{article.summary}</p>
      <div className="mt-auto flex items-center justify-between gap-3 pt-5 text-base">
        <span className="tabular text-muted">{article.readMinutes} min read</span>
        <span aria-hidden="true" className="inline-flex items-center gap-1.5 font-semibold text-brand-700">
          Read article
          <ArrowRight className="h-5 w-5 text-gold-600" />
        </span>
      </div>
    </li>
  );
}
