"use client";

import * as React from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Photo, type PhotoSource } from "@/components/ui/photo";
import { cn } from "@/lib/cn";
import { GALLERY_COLLAPSED, galleryView, parseGalleryPage } from "@/lib/gallery-pages";
import { GALLERY_PHOTOS } from "./photos";

/*
 * MHSSS photographs with an enlarged view. The grid starts with two rows;
 * "View more photos" opens up to 16 per page, with pagination (?page=) when
 * there are more. The enlarged view shows a one-line description under the
 * photograph, which is also the dialog's accessible description. Arrow keys move between photographs; Esc closes and focus
 * returns to the photograph that opened it.
 */

const NAV_BUTTON =
  "inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-line bg-surface text-foreground transition-colors hover:bg-ink-100";
const PAGE_BUTTON =
  "inline-flex h-12 min-w-[3rem] items-center justify-center gap-1 rounded-md border border-line bg-surface px-3 text-base font-medium text-foreground transition-colors hover:bg-ink-100 disabled:pointer-events-none disabled:opacity-50";

export function MediaGallery({
  photos = GALLERY_PHOTOS,
  page,
}: {
  photos?: PhotoSource[];
  /** The ?page= value, read by the server page. */
  page?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const requested = parseGalleryPage(page);

  const [expanded, setExpanded] = React.useState(false);
  const [index, setIndex] = React.useState<number | null>(null);
  const opener = React.useRef<HTMLButtonElement | null>(null);
  const top = React.useRef<HTMLDivElement | null>(null);
  const firstNew = React.useRef<number | null>(null);
  const gridRef = React.useRef<HTMLUListElement | null>(null);

  const count = photos.length;
  const view = galleryView(count, requested, expanded);
  const shown = photos.slice(view.start, view.end);
  // Once opened (or on a later page), offer the way back to the first rows.
  const showLess = !view.showMore && count > GALLERY_COLLAPSED;
  const current = index !== null ? photos[index] : null;

  const step = React.useCallback(
    (delta: number) => setIndex((i) => (i === null ? i : (i + delta + count) % count)),
    [count]
  );

  // After "View more", move focus to the first newly shown photograph.
  React.useEffect(() => {
    if (firstNew.current === null || !gridRef.current) return;
    const button = gridRef.current.querySelectorAll<HTMLButtonElement>("button")[firstNew.current];
    firstNew.current = null;
    button?.focus();
  }, [expanded]);

  function collapse() {
    setExpanded(false);
    if (view.page > 1) router.push(pathname, { scroll: false });
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function goToPage(target: number) {
    setExpanded(true);
    router.push(target <= 1 ? pathname : `${pathname}?page=${target}`, { scroll: false });
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div ref={top} className="scroll-mt-6">
      <ul ref={gridRef} className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
        {shown.map((photo, i) => {
          const at = view.start + i;
          return (
            <li key={photo.src.src}>
              <button
                type="button"
                onClick={(e) => {
                  opener.current = e.currentTarget;
                  setIndex(at);
                }}
                aria-label={`Enlarge photograph: ${photo.alt}`}
                className="group block w-full rounded-xl focus-visible:outline-offset-4"
              >
                <Photo
                  photo={photo}
                  sizes="(min-width: 1400px) 330px, (min-width: 1024px) 24vw, (min-width: 768px) 32vw, 48vw"
                  className="aspect-[4/3] w-full transition-opacity duration-150 group-hover:opacity-90 motion-reduce:transition-none"
                />
              </button>
            </li>
          );
        })}
      </ul>

      {view.showMore && (
        <div className="mt-6">
          <button
            type="button"
            className="btn-outline h-12"
            onClick={() => {
              firstNew.current = view.end;
              setExpanded(true);
            }}
          >
            View more photos
            <ChevronDown className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      )}

      {view.showPagination && (
        <nav aria-label="Photograph pages" className="mt-6 flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={PAGE_BUTTON}
            onClick={() => goToPage(view.page - 1)}
            disabled={view.page <= 1}
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            Previous
          </button>
          {Array.from({ length: view.totalPages }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              type="button"
              className={cn(PAGE_BUTTON, "tabular", p === view.page && "border-primary bg-primary text-paper hover:bg-primary")}
              aria-current={p === view.page ? "page" : undefined}
              aria-label={`Page ${p}`}
              onClick={() => goToPage(p)}
            >
              {p}
            </button>
          ))}
          <button
            type="button"
            className={PAGE_BUTTON}
            onClick={() => goToPage(view.page + 1)}
            disabled={view.page >= view.totalPages}
          >
            Next
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </nav>
      )}

      {showLess && (
        <div className="mt-6">
          <button type="button" className="btn-outline h-12" onClick={collapse}>
            View fewer photos
            <ChevronUp className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      )}

      <Dialog open={index !== null} onOpenChange={(o) => !o && setIndex(null)}>
        <DialogContent
          className="max-w-5xl gap-4 p-4 sm:p-6"
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            opener.current?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") {
              e.preventDefault();
              step(1);
            } else if (e.key === "ArrowLeft") {
              e.preventDefault();
              step(-1);
            }
          }}
        >
          {current && (
            <>
              <DialogTitle className="sr-only">{current.alt}</DialogTitle>
              <div className="mt-8 flex justify-center">
                <Image
                  key={current.src.src}
                  src={current.src}
                  alt={current.alt}
                  sizes="(min-width: 1100px) 1000px, 92vw"
                  quality={90}
                  placeholder="blur"
                  className="h-auto max-h-[70dvh] w-auto max-w-full rounded-lg object-contain"
                  style={{ maxWidth: `min(100%, ${Math.min(current.src.width, 1000)}px)` }}
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <button type="button" onClick={() => step(-1)} className={NAV_BUTTON} aria-label="Previous photograph">
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <DialogDescription
                  aria-live="polite"
                  title={current.caption}
                  className="min-w-0 flex-1 text-center text-base text-foreground sm:truncate"
                >
                  {current.caption ?? <span className="sr-only">{current.alt}</span>}
                </DialogDescription>
                <button type="button" onClick={() => step(1)} className={NAV_BUTTON} aria-label="Next photograph">
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
