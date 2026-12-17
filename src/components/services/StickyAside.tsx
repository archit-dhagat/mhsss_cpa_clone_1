"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Sticky side panel that never hides its own end: when it is taller than the
 * window, its top offset goes negative so its bottom stays in view.
 * Sticky only from lg up (see the class); on phones it is a normal block.
 */
export function StickyAside({ children, gap = 24 }: { children: ReactNode; gap?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const place = () => {
      el.style.top = `${Math.min(gap, window.innerHeight - el.offsetHeight - gap)}px`;
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    window.addEventListener("resize", place);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", place);
    };
  }, [gap]);
  return (
    <div ref={ref} className="lg:sticky lg:top-6">
      {children}
    </div>
  );
}
