import type { Metadata } from "next";
import Link from "next/link";
import { FileText, Mail, Phone } from "lucide-react";
import { BRAND, agencyPageTitle } from "@/components/brand/brand";
import { SITE_CONTENT, confirmed } from "@/components/brand/site-content";
import { MediaGallery } from "@/components/landing/MediaGallery";
import { PageIntro } from "@/components/landing/PageIntro";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import { ToBeConfirmed } from "@/components/landing/ToBeConfirmed";
import { InfoTip } from "@/components/ui/InfoTip";

export const metadata: Metadata = { title: { absolute: agencyPageTitle("Media") } };

/*
 * Photographs supplied by MHSSS (alt text only; no one is named). Press
 * releases and the media contact come from SITE_CONTENT.media and show
 * "To be confirmed by the CPA" until supplied.
 */
export default function MediaPage() {
  const releases = SITE_CONTENT.media.pressReleases.filter((r) => r.title.trim() && r.href.trim());
  const phone = confirmed(SITE_CONTENT.media.enquiries.phone);
  const email = confirmed(SITE_CONTENT.media.enquiries.email);

  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <PublicHeader />
      <main id="main-content" className="flex flex-1 flex-col">
        <PageIntro id="media-heading" title="Media" />

        <section aria-labelledby="photos-heading" className="mx-auto w-full max-w-page px-4 pb-12 sm:px-6 lg:px-8 lg:pb-16">
          <h2 id="photos-heading" className="flex items-center gap-1 text-display-sm">
            Photographs
            <InfoTip label="About the photographs">Supplied by the {BRAND.ministry}. Select a photograph to see it larger.</InfoTip>
          </h2>
          <div className="mt-6">
            <MediaGallery />
          </div>
        </section>

        <div className="bg-surface">
          <div className="mx-auto grid w-full max-w-page grid-cols-1 gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-16">
            <section aria-labelledby="releases-heading">
              <h2 id="releases-heading" className="text-display-sm">
                Press releases
              </h2>
              {releases.length === 0 ? (
                <ToBeConfirmed className="mt-6 bg-background" />
              ) : (
                <ul className="mt-6 flex flex-col gap-2">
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
              <h2 id="enquiries-heading" className="text-display-sm">
                Media enquiries
              </h2>
              {phone || email ? (
                <ul className="mt-6 flex flex-col gap-1 text-lg text-foreground">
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
                <ToBeConfirmed className="mt-6 bg-background" />
              )}
            </section>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
