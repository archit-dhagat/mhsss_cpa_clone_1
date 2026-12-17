import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/*
 * One type and spacing scale for the public pages (landing, about, contact,
 * news, media, search, adoption, report a concern, help).
 *
 *   Page title (h1)     text-display, in PageIntro
 *   Section title (h2)  text-display-sm
 *   Lead line           text-lg, muted, under a section title
 *   Card title (h3)     text-lg semibold
 *   Body text           text-base / text-lg for reading text
 *   Icon tile           48px tile, 24px icon
 *   Section rhythm      py-12 lg:py-16 inside the page container
 *   Title to content    mt-8
 */

/** Page container: same width and side padding as the header and footer. */
export const CONTAINER = "mx-auto w-full max-w-page px-4 sm:px-6 lg:px-8";
/** Vertical rhythm for every section. */
export const SECTION_Y = "py-12 lg:py-16";
/** Container plus rhythm: the inner wrapper of a section. */
export const SECTION = `${CONTAINER} ${SECTION_Y}`;

export const PAGE_TITLE = "max-w-3xl text-display";
export const SECTION_TITLE = "text-display-sm";
export const SECTION_LEAD = "mt-3 max-w-2xl text-lg leading-relaxed text-muted";
/** Space between a section title (and lead) and the section's content. */
export const SECTION_BODY = "mt-8";
export const CARD_TITLE = "text-lg font-semibold leading-snug text-foreground";
export const ICON_TILE = "flex h-12 w-12 shrink-0 items-center justify-center rounded-lg";
export const ICON = "h-6 w-6";

/** Clickable cards: border and a 1px ring of the same colour on hover and focus. */
export const CARD_HOVER_GREEN =
  "ring-1 ring-transparent hover:border-primary hover:ring-primary focus-within:border-primary focus-within:ring-primary";
export const CARD_HOVER_ORANGE =
  "ring-1 ring-transparent hover:border-gold-600 hover:ring-gold-600 focus-within:border-gold-600 focus-within:ring-gold-600";
export const CARD_HOVER_RED =
  "ring-1 ring-transparent hover:border-danger-600 hover:ring-danger-600 focus-within:border-danger-600 focus-within:ring-danger-600";

/** Section h2 with an optional lead line and an optional "i" button beside the title. */
export function SectionHeading({
  id,
  title,
  lead,
  info,
  className,
}: {
  id: string;
  title: ReactNode;
  lead?: ReactNode;
  /** An InfoTip, shown beside the title. */
  info?: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <h2 id={id} className={cn(SECTION_TITLE, info ? "flex items-center gap-1" : undefined)}>
        {title}
        {info}
      </h2>
      {lead && <p className={SECTION_LEAD}>{lead}</p>}
    </div>
  );
}
