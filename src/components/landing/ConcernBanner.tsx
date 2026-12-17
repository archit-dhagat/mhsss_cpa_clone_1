import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { SITE_CONTENT } from "@/components/brand/site-content";
import { CONTAINER } from "./Section";

export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^+\d]/g, "")}`;
}

const TEL = "inline-flex min-h-[2.75rem] items-center whitespace-nowrap font-semibold underline underline-offset-4 hover:no-underline focus-visible:outline-paper";

/**
 * Slim orange strip under the public header: the emergency numbers and a
 * "Report" button. Shown on every public information page except
 * Report a concern itself.
 */
export function ConcernBanner() {
  const { mhsss, cpa, police } = SITE_CONTENT.contact.hotlines;
  return (
    <div role="region" aria-label="Report a concern" className="bg-gold-700 text-[rgb(var(--on-gold))]">
      <div className={`${CONTAINER} flex flex-wrap items-center gap-x-5 gap-y-1 py-2 text-base`}>
        <p className="flex min-h-[2.75rem] items-center gap-2">
          <TriangleAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>
            <span className="sm:hidden">Child in danger? Call </span>
            <span className="hidden sm:inline">Is a child in danger right now? Call the police on </span>
            <a href={telHref(police)} className={TEL}>
              {police}
            </a>
            .
          </span>
        </p>
        <p className="order-3 flex w-full flex-wrap items-center gap-x-5 sm:order-none sm:w-auto">
          <span>
            MHSSS hotline:{" "}
            <a href={telHref(mhsss)} className={TEL}>
              {mhsss}
            </a>
          </span>
          <span>
            CPA hotline:{" "}
            <a href={telHref(cpa)} className={TEL}>
              {cpa}
            </a>
          </span>
        </p>
        <Link
          href="/public/report-concern"
          className="ml-auto inline-flex h-11 shrink-0 items-center justify-center rounded-md bg-[rgb(var(--on-gold))] px-5 text-base font-semibold text-[rgb(var(--gold-700))] transition-colors hover:bg-[rgb(var(--on-gold)/0.9)] focus-visible:outline-paper"
        >
          Report
        </Link>
      </div>
    </div>
  );
}
