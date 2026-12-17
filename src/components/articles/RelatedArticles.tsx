import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { articleHref, articlesForTopic, type ArticleTopic } from "@/content/articles";
import { cn } from "@/lib/cn";

/**
 * Compact "Read more" block for other pages: up to three article links for
 * the given topics, in registry order. Renders nothing when none match.
 */
export function RelatedArticles({
  topics,
  title = "Read more",
  limit = 3,
  className,
}: {
  topics: ArticleTopic[];
  title?: string;
  limit?: number;
  className?: string;
}) {
  const items = articlesForTopic(topics).slice(0, limit);
  if (items.length === 0) return null;
  const id = `read-more-${topics.join("-")}`;
  return (
    <section aria-labelledby={id} className={cn("rounded-xl border border-line bg-surface p-5 shadow-xs sm:p-6", className)}>
      <h2 id={id} className="text-lg font-semibold leading-snug text-foreground">
        {title}
      </h2>
      <ul className="mt-2 divide-y divide-line">
        {items.map((a) => (
          <li key={a.slug}>
            <Link
              href={articleHref(a.slug)}
              className="group flex min-h-[3rem] items-center justify-between gap-3 py-2 text-base font-medium text-brand-700"
            >
              <span className="min-w-0 underline-offset-4 group-hover:underline">{a.title}</span>
              <ArrowRight className="h-5 w-5 shrink-0 text-gold-600" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      <Link
        href="/articles"
        className="mt-2 inline-flex min-h-[3rem] items-center text-base font-semibold text-brand-700 underline-offset-4 hover:underline"
      >
        All articles
      </Link>
    </section>
  );
}
