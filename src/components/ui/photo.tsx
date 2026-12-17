import Image, { type StaticImageData } from "next/image";
import { cn } from "@/lib/cn";

export interface PhotoSource {
  src: StaticImageData;
  /** Describes what is visibly in the photograph. */
  alt: string;
  /** CSS object-position focal point, e.g. "60% 30%". */
  position?: string;
  /** Optional caption (slideshow, Media gallery). Comes from client-supplied content, never invented. */
  caption?: string;
}

/**
 * A photograph in a rounded frame. Give the frame its size and aspect ratio
 * through `className` (e.g. `aspect-[16/9] w-full`) and always pass `sizes`.
 * A neutral inset hairline keeps pale edges from bleeding into the surface.
 */
export function Photo({
  photo,
  sizes,
  priority = false,
  className,
  position,
}: {
  photo: PhotoSource;
  sizes: string;
  /** Only for the one image that is above the fold on first load. */
  priority?: boolean;
  className?: string;
  position?: string;
}) {
  return (
    <span className={cn("relative block overflow-hidden rounded-xl bg-ink-200", className)}>
      <Image
        src={photo.src}
        alt={photo.alt}
        fill
        sizes={sizes}
        priority={priority}
        quality={90}
        placeholder="blur"
        className="object-cover"
        style={{ objectPosition: position ?? photo.position ?? "50% 50%" }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-black/10 dark:ring-white/10"
      />
    </span>
  );
}
