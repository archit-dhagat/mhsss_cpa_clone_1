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
  /** `inverse` for the green masthead / hero; `default` for light surfaces. */
  tone?: "default" | "inverse";
  size?: "sm" | "md" | "lg";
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
export function BrandMark({ variant = "agency", tone = "default", size = "md", className }: BrandMarkProps) {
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
    <span className={cn("inline-flex min-w-0 max-w-full items-center gap-3", className)}>
      {artwork && ministryLogo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={ministryLogo}
          alt={BRAND.ministry}
          className={cn(s.logo, "hidden w-auto shrink-0 sm:block", inverse && "rounded-full bg-white p-0.5")}
        />
      ) : null}
      {artwork ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={artwork}
          alt={BRAND.agency}
          className={cn(s.logo, "w-auto shrink-0", needsPlate && "rounded-md bg-white px-1.5 py-1")}
        />
      ) : (
        <span
          aria-hidden="true"
          className={cn(s.bar, "w-[3px] shrink-0 rounded-full", inverse ? "bg-gold-400" : "bg-brand-600")}
          style={inverse ? { backgroundColor: "rgb(var(--flag-gold))" } : undefined}
        />
      )}
      <span className="flex min-w-0 flex-col leading-none">
        <span
          className={cn(
            s.title,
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
            inverse ? "text-paper/70" : "text-muted"
          )}
        >
          {artwork && variant === "agency" ? `${BRAND.agency} · ${BRAND.country}` : sub}
        </span>
      </span>
    </span>
  );
}
