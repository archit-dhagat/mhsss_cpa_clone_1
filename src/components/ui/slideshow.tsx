"use client";

import * as React from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { cn } from "@/lib/cn";
import type { PhotoSource } from "./photo";

const CONTROL =
  "inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-paper/90 transition-colors hover:bg-paper/15 hover:text-paper focus-visible:outline-paper";

/**
 * Photograph slideshow: a slow crossfade that moves on every few seconds.
 *
 * - Pause / play button, plus previous, next and one dot per photograph.
 * - Pauses while the pointer is over it, while it has keyboard focus, and
 *   while the tab is hidden.
 * - Does not start by itself when the visitor prefers reduced motion.
 * - Every slide is stacked in one fixed-ratio frame, so nothing shifts.
 * - Only the first photograph loads eagerly.
 *
 * Controls sit on a dark field below the frame; no text is laid over photos.
 */
export function Slideshow({
  slides,
  sizes,
  intervalMs = 5000,
  label = "Photographs",
  className,
  frameClassName,
}: {
  slides: PhotoSource[];
  sizes: string;
  intervalMs?: number;
  /** Accessible name for the slideshow region. */
  label?: string;
  className?: string;
  /** Aspect ratio and radius of the frame, e.g. `aspect-[4/3] rounded-2xl`. */
  frameClassName?: string;
}) {
  const count = slides.length;
  const [index, setIndex] = React.useState(0);
  // Starts "playing" on the server and the first client render, so markup matches.
  const [playing, setPlaying] = React.useState(true);
  const [held, setHeld] = React.useState(false);
  const [reduced, setReduced] = React.useState(false);
  // Slides the visitor has reached: later photographs load only when needed.
  const [reached, setReached] = React.useState(1);

  React.useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      setReduced(query.matches);
      if (query.matches) setPlaying(false);
    };
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);

  const go = React.useCallback(
    (next: number) => {
      const target = ((next % count) + count) % count;
      setIndex(target);
      setReached((value) => Math.max(value, target + 1));
    },
    [count]
  );

  React.useEffect(() => {
    if (!playing || held || count < 2) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        setIndex((value) => {
          const target = (value + 1) % count;
          setReached((seen) => Math.max(seen, target + 1));
          return target;
        });
      }
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [playing, held, count, intervalMs]);

  // Load the upcoming photograph a little ahead of the crossfade.
  const preload = Math.min(count, Math.max(reached, index + 2));

  return (
    <section
      aria-roledescription="carousel"
      aria-label={label}
      className={cn("min-w-0", className)}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocusCapture={() => setHeld(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHeld(false);
      }}
    >
      <div
        className={cn("relative w-full overflow-hidden bg-ink-200", frameClassName ?? "aspect-[4/3] rounded-2xl")}
        aria-live={playing ? "off" : "polite"}
      >
        {slides.map((slide, i) => {
          const active = i === index;
          if (i >= preload && !active) return null;
          return (
            <div
              key={slide.src.src}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${count}`}
              aria-hidden={!active}
              className={cn(
                "absolute inset-0 transition-opacity ease-in-out",
                reduced ? "duration-0" : "duration-1000",
                active ? "opacity-100" : "opacity-0"
              )}
            >
              <Image
                src={slide.src}
                alt={active ? slide.alt : ""}
                fill
                sizes={sizes}
                priority={i === 0}
                placeholder="blur"
                className="object-cover"
                style={{ objectPosition: slide.position ?? "50% 50%" }}
              />
            </div>
          );
        })}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-black/10"
        />
      </div>

      {/* Captions come only from client-supplied content. The line keeps its height so nothing shifts. */}
      {slides.some((slide) => slide.caption) && (
        <p className="mt-2 min-h-[1.5rem] px-1 text-[0.9375rem] text-paper/85">{slides[index].caption}</p>
      )}

      {count > 1 && (
        <div className="mt-2 flex items-center gap-1">
          <button type="button" className={CONTROL} onClick={() => go(index - 1)} aria-label="Previous photograph">
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <div className="flex items-center" role="group" aria-label="Choose a photograph">
            {slides.map((slide, i) => (
              <button
                key={slide.src.src}
                type="button"
                onClick={() => go(i)}
                aria-label={`Photograph ${i + 1} of ${count}`}
                aria-current={i === index ? "true" : undefined}
                className="group inline-flex h-12 w-7 items-center justify-center rounded focus-visible:outline-paper"
              >
                <span
                  className={cn(
                    "h-2 rounded-full transition-[width,background-color] duration-300",
                    i === index ? "w-5 bg-[rgb(var(--flag-gold))]" : "w-2 bg-paper/40 group-hover:bg-paper/70"
                  )}
                />
              </button>
            ))}
          </div>
          <button type="button" className={CONTROL} onClick={() => go(index + 1)} aria-label="Next photograph">
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setPlaying((value) => !value)}
            className="ml-auto inline-flex h-12 items-center gap-2 rounded-full px-4 text-[0.9375rem] font-medium text-paper/90 transition-colors hover:bg-paper/15 hover:text-paper focus-visible:outline-paper"
          >
            {playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
            {playing ? "Pause" : "Play"}
            <span className="sr-only"> slideshow</span>
          </button>
        </div>
      )}
    </section>
  );
}
