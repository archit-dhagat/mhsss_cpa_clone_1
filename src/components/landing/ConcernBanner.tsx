import Link from "next/link";
import { ArrowRight, TriangleAlert } from "lucide-react";
import { SITE_CONTENT } from "@/components/brand/site-content";
import { telHref } from "@/lib/phone";
import { CONTAINER } from "./Section";

/* Each link fills the strip's full 40px height, so the tap target is the strip, not the glyphs. */
const LINK =
  "tabular inline-flex min-h-[2.5rem] items-center rounded-sm px-1 font-semibold underline decoration-paper/50 underline-offset-[3px] transition-[text-decoration-color] duration-150 hover:decoration-paper focus-visible:outline-paper motion-reduce:transition-none";

/**
 * Slim deep-red alert strip above the public header: the emergency numbers
 * and a "Report" link. Shown on every public information page except
 * Report a concern itself.
 */
export function ConcernBanner() {
  const { mhsss, cpa, police } = SITE_CONTENT.contact.hotlines;
  return (
    <div role="region" aria-label="Child in danger" className="bg-danger-800 text-paper">
      <div className={`${CONTAINER} flex min-h-[2.5rem] items-center gap-x-4 text-[0.9375rem] leading-none`}>
        <p className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5">
          <TriangleAlert className="mr-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="font-semibold">Child in danger?</span>
          {/* Phones: the two lines that matter most. */}
          <span className="inline-flex items-center sm:hidden">
            Call
            <a href={telHref(police)} className={`${LINK} ml-0.5`}>
              <span className="sr-only">Police </span>
              {police}
            </a>
            <span aria-hidden="true" className="text-paper/70">·</span>
            <a href={telHref(mhsss)} className={LINK}>
              <span className="sr-only">MHSSS hotline </span>
              {mhsss}
            </a>
          </span>
          <span className="hidden items-center sm:inline-flex">
            Police
            <a href={telHref(police)} className={`${LINK} ml-0.5`}>
              {police}
            </a>
            <span aria-hidden="true" className="px-1 text-paper/70">·</span>
            MHSSS
            <a href={telHref(mhsss)} className={`${LINK} ml-0.5`}>
              {mhsss}
            </a>
            <span aria-hidden="true" className="px-1 text-paper/70">·</span>
            CPA
            <a href={telHref(cpa)} className={`${LINK} ml-0.5`}>
              {cpa}
            </a>
          </span>
        </p>
        <Link
          href="/public/report-concern"
          className="group inline-flex min-h-[2.5rem] shrink-0 items-center gap-1 rounded-sm font-semibold underline decoration-paper/50 underline-offset-[3px] transition-[text-decoration-color] duration-150 hover:decoration-paper focus-visible:outline-paper motion-reduce:transition-none"
        >
          Report
          <ArrowRight
            className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none"
            aria-hidden="true"
          />
        </Link>
      </div>
    </div>
  );
}
