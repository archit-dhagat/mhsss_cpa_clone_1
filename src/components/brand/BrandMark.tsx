"use client";

import { cn } from "@/lib/cn";
import { BRAND } from "./brand";
import { useBrandAssets } from "./BrandProvider";

export interface BrandMarkProps {
  /**
   * `agency`  - "Childcare and Protection Agency" over the ministry line (the lockup).
   * `product` - "Childcare Portal" over a short agency line (tight spaces, mobile).
   */
  variant?: "agency" | "product";
  /** `inverse` for the deep green footer; `default` for light surfaces (plated in the dark theme). */
  tone?: "default" | "inverse";
  size?: "sm" | "md" | "lg";
  /** Title only, no sub-line (narrow phone headers). */
  compact?: boolean;
  /** Logo artwork only, no text (the text still shows when there is no artwork). */
  logoOnly?: boolean;
  className?: string;
}

const SIZES = {
  sm: { title: "text-[0.9375rem]", sub: "text-[0.625rem]", logo: "h-9", bar: "h-7" },
  md: { title: "text-[1.0625rem]", sub: "text-2xs", logo: "h-12", bar: "h-9" },
  lg: { title: "text-2xl", sub: "text-xs", logo: "h-16", bar: "h-12" },
} as const;

/**
 * Brand lockup. Renders the supplied artwork from `public/brand/` when it
 * exists; otherwise a typographic wordmark. It never draws a crest.
 */
export function BrandMark({ variant = "agency", tone = "default", size = "md", compact = false, logoOnly = false, className }: BrandMarkProps) {
  const { logo, logoReversed, ministryLogo } = useBrandAssets();
  const s = SIZES[size];
  const inverse = tone === "inverse";

  const title = variant === "agency" ? BRAND.agency : BRAND.product;
  const sub =
    variant === "agency"
      ? `${BRAND.ministry} · ${BRAND.country}`
      : `${BRAND.agencyShort} · ${BRAND.ministryShort} ${BRAND.country}`;

  const artwork = inverse ? logoReversed ?? logo : logo;
  const needsPlate = inverse && !logoReversed && !!logo;

  return (
    <span className={cn("inline-flex min-w-0 max-w-full items-center", compact ? "gap-2" : "gap-3", className)}>
      {artwork && ministryLogo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={ministryLogo}
          alt={BRAND.ministry}
          className={cn(s.logo, "hidden w-auto shrink-0 sm:block", inverse ? "rounded-full bg-paper p-0.5" : "mix-blend-multiply dark:rounded-full dark:bg-paper dark:p-0.5 dark:mix-blend-normal")}
        />
      ) : null}
      {artwork ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={artwork}
          alt={BRAND.agency}
          className={cn(s.logo, "w-auto shrink-0", needsPlate ? "rounded-md bg-paper px-1.5 py-1" : !inverse && "mix-blend-multiply dark:rounded-md dark:bg-paper dark:px-1.5 dark:py-1 dark:mix-blend-normal")}
        />
      ) : (
        <span
          aria-hidden="true"
          className={cn(s.bar, "w-[3px] shrink-0 rounded-full", inverse ? "bg-gold-500" : "bg-brand-600")}
        />
      )}
      <span className={cn("flex min-w-0 flex-col leading-none", logoOnly && artwork && "hidden")}>
        <span
          className={cn(
            compact ? "text-sm" : s.title,
            "truncate font-display font-semibold tracking-tight",
            inverse ? "text-paper" : "text-brand-900"
          )}
          style={{ fontVariationSettings: '"wght" 600' }}
        >
          {artwork && variant === "agency" ? BRAND.product : title}
        </span>
        <span
          className={cn(
            s.sub,
            "mt-1 truncate font-medium tracking-[0.02em]",
            compact && "hidden",
            inverse ? "text-paper/70" : "text-muted"
          )}
        >
          {artwork && variant === "agency" ? `${BRAND.agency} · ${BRAND.country}` : sub}
        </span>
      </span>
    </span>
  );
}
