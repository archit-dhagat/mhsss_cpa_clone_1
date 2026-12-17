/**
 * Shape of one article on /articles/<slug>. Every article uses this one
 * template; content files only supply data. Plain strings only: no HTML,
 * no markdown. Section ids are stable anchors other pages may link to
 * (e.g. /articles/settling-into-day-care#first-week), so never rename them.
 */

export type ArticleCategory =
  | "Child protection"
  | "Parenting"
  | "Choosing childcare"
  | "For day care centres"
  | "Adoption and foster care";

export type ArticleAudience = "Parents and carers" | "Day care centres" | "Professionals" | "Families" | "Everyone";

/** Topics used to show related articles on other pages of the portal. */
export type ArticleTopic =
  | "report"
  | "search"
  | "subsidy"
  | "licence"
  | "adoption"
  | "foster"
  | "parenting"
  | "provider";

export type ArticleBlock =
  | { kind: "p"; text: string }
  | { kind: "list"; items: string[] }
  /** Things to tick off; printed with empty boxes. */
  | { kind: "checklist"; items: string[] }
  | { kind: "steps"; items: { title: string; text: string }[] }
  | { kind: "callout"; tone: "info" | "warning"; title?: string; text: string }
  /** Two-column comparison, e.g. adoption vs foster care. */
  | { kind: "compare"; columns: [string, string]; rows: { label: string; values: [string, string] }[] };

export interface ArticleSection {
  /** Stable kebab-case anchor. */
  id: string;
  heading: string;
  blocks: ArticleBlock[];
}

export interface ArticleSource {
  label: string;
  href?: string;
}

export interface Article {
  /** Kebab-case, also the file name. */
  slug: string;
  title: string;
  /** One sentence shown under the title and on cards. */
  summary: string;
  category: ArticleCategory;
  audience: ArticleAudience[];
  topics: ArticleTopic[];
  readMinutes: number;
  /** 2 to 4 key points, shown in an "In short" box at the top. */
  inShort: string[];
  sections: ArticleSection[];
  /** The next step for the reader, shown as a card with one button. */
  action?: { title: string; text: string; label: string; href: string };
  /** Slugs of 2 or 3 related articles. */
  related: string[];
  /** Public sources the content relies on (laws, UNICEF/WHO guidance, CPA material). */
  sources: ArticleSource[];
  /** Key of the photo in src/components/landing/photos.ts PHOTOS, if any. */
  photo?: string;
}
