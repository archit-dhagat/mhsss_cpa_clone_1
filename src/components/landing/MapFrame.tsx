"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Google Maps embed that fills its positioned parent. The embed draws its map
 * at the size the frame had when it loaded and does not redraw on resize
 * (switching to a phone layout, rotating a device), leaving a 300x150 map in
 * a corner. When the parent's width changes noticeably, the frame is remounted
 * so the map loads again at the new size.
 */
export function MapFrame({ src, title }: { src: string; title: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [key, setKey] = useState(0);

  useEffect(() => {
    const box = ref.current?.parentElement;
    if (!box || typeof ResizeObserver === "undefined") return;
    let width = box.clientWidth;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const next = box.clientWidth;
        if (Math.abs(next - width) > 48) {
          width = next;
          setKey((k) => k + 1);
        }
      }, 300);
    });
    observer.observe(box);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  return (
    <iframe
      key={key}
      ref={ref}
      src={src}
      title={title}
      loading="lazy"
      referrerPolicy="no-referrer-when-downgrade"
      width="100%"
      height="100%"
      className="absolute inset-0 block h-full w-full border-0"
    />
  );
}
