import type { Article, ArticleCategory, ArticleTopic } from "./types";
import { article as adoptionOrFosterCare } from "./adoption-or-foster-care";
import { article as bodySafety } from "./body-safety";
import { article as dutyToReport } from "./duty-to-report";
import { article as keepingChildrenSafeOnline } from "./keeping-children-safe-online";
import { article as positiveDiscipline } from "./positive-discipline";
import { article as preparingForCpaAssessment } from "./preparing-for-cpa-assessment";
import { article as safeDayCareChecklist } from "./safe-day-care-checklist";
import { article as safeguardingPoliciesForDayCares } from "./safeguarding-policies-for-day-cares";
import { article as settlingIntoDayCare } from "./settling-into-day-care";
import { article as signsOfChildAbuse } from "./signs-of-child-abuse";
import { article as workingWithParents } from "./working-with-parents";

export type { Article, ArticleBlock, ArticleCategory, ArticleSection, ArticleTopic } from "./types";

/** Every article, in reading order within each category. Plain data: no React here. */
export const ARTICLES: Article[] = [
  signsOfChildAbuse,
  dutyToReport,
  bodySafety,
  settlingIntoDayCare,
  positiveDiscipline,
  keepingChildrenSafeOnline,
  safeDayCareChecklist,
  safeguardingPoliciesForDayCares,
  preparingForCpaAssessment,
  workingWithParents,
  adoptionOrFosterCare,
];

/** Order of the category groups on /articles. */
export const CATEGORIES: ArticleCategory[] = [
  "Child protection",
  "Parenting",
  "Choosing childcare",
  "For day care centres",
  "Adoption and foster care",
];

export function getArticle(slug: string): Article | undefined {
  return ARTICLES.find((a) => a.slug === slug);
}

/** Articles tagged with any of the topics, in registry order. */
export function articlesForTopic(topic: ArticleTopic | ArticleTopic[]): Article[] {
  const wanted = Array.isArray(topic) ? topic : [topic];
  return ARTICLES.filter((a) => a.topics.some((t) => wanted.includes(t)));
}

/** Related articles that exist; unknown slugs are skipped. */
export function relatedArticles(article: Article): Article[] {
  return article.related.map(getArticle).filter((a): a is Article => Boolean(a));
}

export function articleHref(slug: string): string {
  return `/articles/${slug}`;
}
