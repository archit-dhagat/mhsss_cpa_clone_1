import { describe, expect, it } from "vitest";
import { ARTICLES, CATEGORIES, articlesForTopic, getArticle, relatedArticles } from "@/content/articles";

describe("articles", () => {
  it("have unique slugs", () => {
    const slugs = ARTICLES.map((a) => a.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it.each(ARTICLES.map((a) => [a.slug, a] as const))("%s is complete and consistent", (_slug, a) => {
    const ids = a.sections.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(a.inShort.length).toBeGreaterThanOrEqual(2);
    expect(a.inShort.length).toBeLessThanOrEqual(4);
    expect(a.sources.length).toBeGreaterThan(0);
    expect(a.sections.length).toBeGreaterThan(0);
    expect(CATEGORIES).toContain(a.category);
    for (const r of a.related) {
      expect(getArticle(r), `${a.slug} links to unknown article ${r}`).toBeDefined();
      expect(r).not.toBe(a.slug);
    }
    for (const s of a.sections) {
      for (const b of s.blocks) {
        if (b.kind === "compare") for (const row of b.rows) expect(row.values).toHaveLength(2);
      }
    }
  });

  it("finds articles by slug and topic", () => {
    expect(getArticle("safe-day-care-checklist")?.title).toBe("What to look for in a safe day care");
    expect(getArticle("nope")).toBeUndefined();
    expect(articlesForTopic("report").map((a) => a.slug)).toContain("signs-of-child-abuse");
    expect(relatedArticles(ARTICLES[0]).every(Boolean)).toBe(true);
  });
});
