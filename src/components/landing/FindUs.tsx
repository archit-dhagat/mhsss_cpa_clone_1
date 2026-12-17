import Link from "next/link";
import { ArrowRight, Clock, ExternalLink } from "lucide-react";
import { SITE_CONTENT, headOffice } from "@/components/brand/site-content";
import { ContactLines, hasAnyContact } from "./ContactLines";
import { CARD_TITLE, SECTION, SECTION_BODY, SectionHeading } from "./Section";
import { ToBeConfirmed } from "./ToBeConfirmed";

/**
 * Head office location: a details panel and a Google Maps embed (keyless
 * embed URL, no API key). Address and hours come from SITE_CONTENT.contact;
 * the map and directions URLs from SITE_CONTENT.location.
 */
export function FindUs({
  id = "find-us-heading",
  title = "Find us",
  panelTitle = "Head office",
  regionalLink = true,
  className,
}: {
  /** Show a link to the regional offices on Contact us. */
  regionalLink?: boolean;
  id?: string;
  title?: string;
  /** Heading of the details panel beside the map. */
  panelTitle?: string;
  className?: string;
}) {
  const office = headOffice();
  const { embedUrl, directionsUrl } = SITE_CONTENT.location;

  return (
    <section id="find-us" aria-labelledby={id} className={className}>
      <div className={SECTION}>
        <SectionHeading id={id} title={title} />
        <div className={`${SECTION_BODY} grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]`}>
          <div className="card flex flex-col p-5 sm:p-6">
            <h3 className={CARD_TITLE}>{panelTitle}</h3>
            <div className="mt-3">
              {hasAnyContact(office) ? <ContactLines contact={office} large /> : <ToBeConfirmed className="mt-1" />}
              {hasAnyContact(office) && !office.hours && (
                <p className="flex min-h-[3rem] items-start gap-3 py-2 text-base text-muted">
                  <Clock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  Opening hours: to be confirmed by the CPA
                </p>
              )}
            </div>
            {regionalLink && (
              <Link
                href="/contact#regional-offices"
                className="mt-2 inline-flex min-h-[3rem] items-center gap-1 self-start rounded text-base font-medium text-brand-700 underline underline-offset-4 hover:no-underline"
              >
                Regional offices
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
            <div className="mt-auto pt-6">
              <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className="btn-primary h-12 w-full sm:w-auto">
                Get directions
                <ExternalLink className="h-5 w-5" aria-hidden="true" />
                <span className="sr-only">(opens Google Maps in a new tab)</span>
              </a>
            </div>
          </div>
          <div className="card relative min-h-[20rem] overflow-hidden sm:min-h-[24rem] lg:min-h-[26rem]">
            <iframe
              src={embedUrl}
              title="Google map showing the CPA head office, 357 Lamaha and East Streets, Georgetown"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="absolute inset-0 block h-full w-full border-0"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
