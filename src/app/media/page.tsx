import type { Metadata } from "next";
import Link from "next/link";
import { FileText, Mail, Phone } from "lucide-react";
import { BRAND, agencyPageTitle } from "@/components/brand/brand";
import { SITE_CONTENT, confirmed } from "@/components/brand/site-content";
import { MediaGallery } from "@/components/landing/MediaGallery";
import { PageIntro } from "@/components/landing/PageIntro";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import { SECTION, SECTION_BODY, SectionHeading } from "@/components/landing/Section";
import { ToBeConfirmed } from "@/components/landing/ToBeConfirmed";
import { InfoTip } from "@/components/ui/InfoTip";

export const metadata: Metadata = { title: { absolute: agencyPageTitle("Media") } };

/*
 * Photographs supplied by MHSSS (alt text only; no one is named). Press
 * releases and the media contact come from SITE_CONTENT.media and show
 * "To be confirmed by the CPA" until supplied.
 */
export default function MediaPage({ searchParams }: { searchParams: { page?: string } }) {
  const releases = SITE_CONTENT.media.pressReleases.filter((r) => r.title.trim() && r.href.trim());
  const phone = confirmed(SITE_CONTENT.media.enquiries.phone);
  const email = confirmed(SITE_CONTENT.media.enquiries.email);

  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <PublicHeader />
      <main id="main-content" className="flex flex-1 flex-col">
        <PageIntro id="media-heading" title="Media" />

        <section aria-labelledby="photos-heading" className={SECTION}>
          <SectionHeading
            id="photos-heading"
            title="Photographs"
            info={
              <InfoTip label="About the photographs">
                Supplied by the {BRAND.ministry}. Select a photograph to see it larger.
              </InfoTip>
            }
          />
          <div className={SECTION_BODY}>
            <MediaGallery page={searchParams.page} />
          </div>
        </section>

        <div className="bg-surface">
          <div className={`${SECTION} grid grid-cols-1 gap-x-10 gap-y-12 lg:grid-cols-2`}>
            <section aria-labelledby="releases-heading">
              <SectionHeading id="releases-heading" title="Press releases" />
              {releases.length === 0 ? (
                <ToBeConfirmed className={`${SECTION_BODY} bg-background`} />
              ) : (
                <ul className={`${SECTION_BODY} flex flex-col gap-2`}>
                  {releases.map((r) => {
                    const date = confirmed(r.dateLabel);
                    return (
                      <li key={r.href}>
                        <Link
                          href={r.href}
                          className="flex min-h-[3.5rem] items-center gap-3 rounded-lg border border-line bg-background px-4 py-3 text-lg font-medium text-foreground hover:border-primary"
                        >
                          <FileText className="h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
                          <span className="min-w-0 flex-1">{r.title}</span>
                          {date && <span className="shrink-0 text-base font-normal text-muted">{date}</span>}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section aria-labelledby="enquiries-heading">
              <SectionHeading id="enquiries-heading" title="Media enquiries" />
              {phone || email ? (
                <ul className={`${SECTION_BODY} flex flex-col gap-1 text-lg text-foreground`}>
                  {phone && (
                    <li className="flex min-h-[3rem] items-center gap-3">
                      <Phone className="h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
                      <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="underline underline-offset-4 hover:no-underline">
                        {phone}
                      </a>
                    </li>
                  )}
                  {email && (
                    <li className="flex min-h-[3rem] items-center gap-3">
                      <Mail className="h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
                      <a href={`mailto:${email}`} className="break-all underline underline-offset-4 hover:no-underline">
                        {email}
                      </a>
                    </li>
                  )}
                </ul>
              ) : (
                <ToBeConfirmed className={`${SECTION_BODY} bg-background`} />
              )}
            </section>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
