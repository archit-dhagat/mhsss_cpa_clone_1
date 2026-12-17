"use client";

import * as React from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Photo } from "@/components/ui/photo";
import { PHOTOS } from "./photos";

/*
 * MHSSS photographs with an enlarged view. Alt text only, no visible captions:
 * the gallery never names a person. Arrow keys move between photographs;
 * Esc closes and focus returns to the photograph that opened it.
 */
const GALLERY = Object.values(PHOTOS);

const NAV_BUTTON =
  "inline-flex h-12 w-12 items-center justify-center rounded-md border border-line bg-surface text-foreground transition-colors hover:bg-ink-100";

export function MediaGallery() {
  const [index, setIndex] = React.useState<number | null>(null);
  const opener = React.useRef<HTMLButtonElement | null>(null);
  const count = GALLERY.length;
  const open = index !== null;
  const current = index !== null ? GALLERY[index] : null;

  const step = React.useCallback((delta: number) => {
    setIndex((i) => (i === null ? i : (i + delta + count) % count));
  }, [count]);

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
        {GALLERY.map((photo, i) => (
          <li key={photo.src.src}>
            <button
              type="button"
              onClick={(e) => {
                opener.current = e.currentTarget;
                setIndex(i);
              }}
              aria-label={`Enlarge photograph ${i + 1} of ${count}: ${photo.alt}`}
              className="group block w-full rounded-xl focus-visible:outline-offset-4"
            >
              <Photo
                photo={photo}
                sizes="(min-width: 1400px) 330px, (min-width: 1024px) 24vw, (min-width: 768px) 32vw, 48vw"
                className="aspect-[4/3] w-full transition-opacity duration-150 group-hover:opacity-90 motion-reduce:transition-none"
              />
            </button>
          </li>
        ))}
      </ul>

      <Dialog open={open} onOpenChange={(o) => !o && setIndex(null)}>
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
          {current && index !== null && (
            <>
              <DialogTitle className="sr-only">
                Photograph {index + 1} of {count}
              </DialogTitle>
              <DialogDescription className="sr-only">{current.alt}</DialogDescription>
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
                <p className="tabular text-base text-muted" aria-live="polite">
                  {index + 1} / {count}
                </p>
                <button type="button" onClick={() => step(1)} className={NAV_BUTTON} aria-label="Next photograph">
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
