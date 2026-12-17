"use client";

import * as React from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { cn } from "@/lib/cn";
import type { PhotoSource } from "./photo";

const CONTROL =
  "inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-ink-700 transition-colors hover:bg-foreground/[0.06] hover:text-foreground";

/**
 * Photograph slideshow: a slow crossfade that moves on every few seconds.
 *
 * - Previous, next and one dot per photograph, centred under the frame.
 * - Pauses while the pointer is over it, while it has keyboard focus, and
 *   while the tab is hidden. Stops for good once the visitor picks a photo.
 * - Does not start by itself when the visitor prefers reduced motion.
 * - Every slide is stacked in one fixed-ratio frame, so nothing shifts.
 * - Only the first photograph loads eagerly.
 *
 * `controls="below"` (default): controls sit on a light field below the frame.
 * `controls="overlay"`: controls sit in a white pill over the photograph and the
 * caption (when there is one) in a small pill; place both with the class props.
 */
export function Slideshow({
  slides,
  sizes,
  intervalMs = 5000,
  label = "Photographs",
  className,
  frameClassName,
  controls = "below",
  controlsClassName,
  captionClassName,
}: {
  slides: PhotoSource[];
  sizes: string;
  intervalMs?: number;
  /** Accessible name for the slideshow region. */
  label?: string;
  className?: string;
  /** Aspect ratio and radius of the frame, e.g. `aspect-[4/3] rounded-2xl`. */
  frameClassName?: string;
  /** Where the controls go: under the frame, or in a pill over the photograph. */
  controls?: "below" | "overlay";
  /** Overlay only: position of the control pill, e.g. `bottom-6 right-6`. */
  controlsClassName?: string;
  /** Overlay only: position of the caption pill, e.g. `bottom-6 left-6`. */
  captionClassName?: string;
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
      // A visitor who picks a photograph takes over: auto-advance stops.
      setPlaying(false);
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

  const overlay = controls === "overlay";

  const prevButton = (
    <button type="button" className={CONTROL} onClick={() => go(index - 1)} aria-label="Previous photograph">
      <ChevronLeft className="h-5 w-5" aria-hidden="true" />
    </button>
  );
  const nextButton = (
    <button type="button" className={CONTROL} onClick={() => go(index + 1)} aria-label="Next photograph">
      <ChevronRight className="h-5 w-5" aria-hidden="true" />
    </button>
  );
  const pauseButton = (
    <button
      type="button"
      className={CONTROL}
      onClick={() => {
        // Pressing Play resumes at once, even with focus or the pointer still on the slideshow.
        if (!playing) setHeld(false);
        setPlaying(!playing);
      }}
      aria-label={playing ? "Pause slideshow" : "Play slideshow"}
    >
      {playing ? <Pause className="h-5 w-5" aria-hidden="true" /> : <Play className="h-5 w-5" aria-hidden="true" />}
    </button>
  );
  const dots = (display: string) => (
    <div className={cn("items-center", display)} role="group" aria-label="Choose a photograph">
      {slides.map((slide, i) => (
        <button
          key={slide.src.src}
          type="button"
          onClick={() => go(i)}
          aria-label={`Photograph ${i + 1} of ${count}`}
          aria-current={i === index ? "true" : undefined}
          className="group inline-flex h-12 w-11 items-center justify-center rounded"
        >
          <span
            className={cn(
              "h-2 rounded-full transition-[width,background-color] duration-300",
              i === index ? "w-5 bg-gold-500" : "w-2 bg-ink-400 group-hover:bg-ink-500"
            )}
          />
        </button>
      ))}
    </div>
  );

  return (
    <section
      aria-roledescription="carousel"
      aria-label={label}
      className={cn("min-w-0", overlay && "relative", className)}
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
                quality={90}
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

      {overlay ? (
        <>
          {/* Captions come only from client-supplied content; no pill when the slide has none. */}
          {slides[index].caption ? (
            <p
              className={cn(
                "absolute max-w-[min(28rem,calc(100%-2rem))] rounded-md bg-surface/95 px-3 py-1.5 text-sm font-medium text-foreground shadow-sm",
                captionClassName ?? "bottom-4 left-4"
              )}
            >
              {slides[index].caption}
            </p>
          ) : null}
          {count > 1 && (
            <div
              className={cn(
                "absolute flex items-center gap-0.5 rounded-full bg-surface px-1 shadow-md",
                controlsClassName ?? "bottom-4 right-4"
              )}
            >
              {prevButton}
              {/* Below 1024px: a count instead of a dot per photograph, so the pill fits. */}
              <span className="tabular px-1 text-sm font-medium text-ink-700 lg:hidden" aria-hidden="true">
                {index + 1} of {count}
              </span>
              {dots("hidden lg:flex")}
              {nextButton}
              <span aria-hidden="true" className="mx-0.5 h-6 w-px bg-line" />
              {pauseButton}
            </div>
          )}
        </>
      ) : (
        <>
          {/* Captions come only from client-supplied content. The line keeps its height so nothing shifts. */}
          {slides.some((slide) => slide.caption) && (
            <p className="mt-2 min-h-[1.5rem] px-1 text-[0.9375rem] text-muted">{slides[index].caption}</p>
          )}

          {count > 1 && (
            <div className="mt-2 flex items-center justify-center gap-1">
              {prevButton}
              {dots("flex")}
              {nextButton}
              {pauseButton}
            </div>
          )}
        </>
      )}
    </section>
  );
}
