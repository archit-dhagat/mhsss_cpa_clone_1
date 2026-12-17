import { describe, expect, it } from "vitest";
import { galleryView, parseGalleryPage } from "@/lib/gallery-pages";

describe("galleryView", () => {
  it("shows two rows and a View more button when collapsed", () => {
    expect(galleryView(40, 1, false)).toMatchObject({ start: 0, end: 8, showMore: true, showPagination: false });
  });

  it("shows 16 per page with pagination for 40 photos once expanded", () => {
    expect(galleryView(40, 1, true)).toMatchObject({ page: 1, totalPages: 3, start: 0, end: 16, showMore: false, showPagination: true });
    expect(galleryView(40, 2, false)).toMatchObject({ page: 2, start: 16, end: 32, showPagination: true });
    expect(galleryView(40, 3, false)).toMatchObject({ page: 3, start: 32, end: 40 });
  });

  it("clamps out-of-range pages", () => {
    expect(galleryView(40, 99, false)).toMatchObject({ page: 3, start: 32 });
    expect(galleryView(40, 0, true)).toMatchObject({ page: 1, start: 0 });
  });

  it("has no pagination for 16 or fewer photos", () => {
    expect(galleryView(11, 1, true)).toMatchObject({ start: 0, end: 11, showPagination: false, totalPages: 1 });
    expect(galleryView(16, 1, true).showPagination).toBe(false);
    expect(galleryView(17, 1, true).showPagination).toBe(true);
  });

  it("has no View more button for 8 or fewer photos", () => {
    expect(galleryView(8, 1, false)).toMatchObject({ end: 8, showMore: false });
  });
});

describe("parseGalleryPage", () => {
  it("reads ?page= and falls back to 1", () => {
    expect(parseGalleryPage("3")).toBe(3);
    expect(parseGalleryPage(null)).toBe(1);
    expect(parseGalleryPage("abc")).toBe(1);
    expect(parseGalleryPage("-2")).toBe(1);
  });
});
