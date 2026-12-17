/**
 * Which photographs the Media gallery shows. Collapsed: the first two rows.
 * After "View more", or on any page after the first: up to PER_PAGE per page,
 * with pagination only when there is more than one page.
 */
export const GALLERY_COLLAPSED = 8;
export const GALLERY_PER_PAGE = 16;

export interface GalleryView {
  /** Current page, clamped to 1..totalPages. */
  page: number;
  totalPages: number;
  start: number;
  end: number;
  /** Show the "View more photos" button. */
  showMore: boolean;
  /** Show Previous / page numbers / Next. */
  showPagination: boolean;
}

export function parseGalleryPage(raw: string | null | undefined): number {
  const n = Number.parseInt(raw ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

export function galleryView(total: number, page: number, expanded: boolean): GalleryView {
  const totalPages = Math.max(1, Math.ceil(total / GALLERY_PER_PAGE));
  const p = Math.min(Math.max(1, Math.floor(page) || 1), totalPages);
  const open = expanded || p > 1;
  if (!open) {
    const end = Math.min(total, GALLERY_COLLAPSED);
    return { page: 1, totalPages, start: 0, end, showMore: total > GALLERY_COLLAPSED, showPagination: false };
  }
  const start = (p - 1) * GALLERY_PER_PAGE;
  return {
    page: p,
    totalPages,
    start,
    end: Math.min(total, start + GALLERY_PER_PAGE),
    showMore: false,
    showPagination: totalPages > 1,
  };
}
