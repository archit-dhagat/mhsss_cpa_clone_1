import { describe, expect, it } from "vitest";
import { SERVICE_SLUGS, getService, isServiceSlug } from "@/lib/services";

describe("service detail pages", () => {
  it.each(SERVICE_SLUGS)("%s has eligibility, steps, documents and an action", (slug) => {
    const s = getService(slug);
    expect(s.slug).toBe(slug);
    expect(s.sections.length).toBeGreaterThan(0);
    expect(s.eligibility.length).toBeGreaterThan(0);
    expect(s.steps.length).toBeGreaterThan(0);
    expect(s.documents.length).toBeGreaterThan(0);
    expect(s.primary.href).toMatch(/^\//);
  });

  it("rejects unknown slugs", () => {
    expect(isServiceSlug("find-a-day-care")).toBe(false);
    expect(isServiceSlug("childcare-subsidy")).toBe(true);
  });

  it("lists every required day care document", () => {
    expect(getService("day-care-licence").documents).toHaveLength(11);
  });
});
