import type { Metadata } from "next";
import Link from "next/link";
import { Flag, Phone, ShieldAlert } from "lucide-react";
import { agencyPageTitle } from "@/components/brand/brand";
import { SITE_CONTENT, confirmed } from "@/components/brand/site-content";
import { FindUs } from "@/components/landing/FindUs";
import { PageIntro } from "@/components/landing/PageIntro";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import { CARD_TITLE, SECTION, SECTION_BODY, SectionHeading } from "@/components/landing/Section";
import { ToBeConfirmed } from "@/components/landing/ToBeConfirmed";
import { REGIONS } from "@/lib/guyana";

export const metadata: Metadata = { title: { absolute: agencyPageTitle("Contact us") } };

/*
 * Structure only. Every phone number, email, address and opening time comes
 * from SITE_CONTENT.contact and shows "To be confirmed by the CPA" until the
 * agency supplies it. There is no contact form: nothing is sent from here.
 */

export default function ContactPage() {
  const emergencyPhone = confirmed(SITE_CONTENT.contact.emergency.phone);
  const emergencyLabel = confirmed(SITE_CONTENT.contact.emergency.label);
  const regional = SITE_CONTENT.contact.regionalOffices;

  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <PublicHeader />
      <main id="main-content" className="flex flex-1 flex-col">
        <PageIntro id="contact-heading" title="Contact us" />

        {/* Child at risk */}
        <section aria-labelledby="emergency-heading">
          <div className={SECTION}>
            <SectionHeading id="emergency-heading" title="A child at risk" />
            <div className={`${SECTION_BODY} flex max-w-3xl flex-col gap-5 rounded-xl border border-gold-200 bg-gold-50 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6`}>
              <div className="flex min-w-0 items-center gap-4">
                <ShieldAlert className="h-7 w-7 shrink-0 text-gold-700" aria-hidden="true" />
                {emergencyPhone ? (
                  <div>
                    <a
                      href={`tel:${emergencyPhone.replace(/[^+\d]/g, "")}`}
                      className="inline-flex min-h-[3rem] items-center text-2xl font-semibold text-foreground underline underline-offset-4 hover:no-underline"
                    >
                      {emergencyLabel && <span className="sr-only">{emergencyLabel}: </span>}
                      <Phone className="mr-2 h-6 w-6 shrink-0 text-gold-700" aria-hidden="true" />
                      {emergencyPhone}
                    </a>
                    {emergencyLabel && <p className="text-base text-ink-700">{emergencyLabel}</p>}
                  </div>
                ) : (
                  <ToBeConfirmed className="flex-1 bg-background" />
                )}
              </div>
              <Link href="/public/report-concern" className="btn-outline h-12 w-full shrink-0 bg-background sm:w-auto">
                <Flag className="h-5 w-5" aria-hidden="true" />
                Report a concern
              </Link>
            </div>
          </div>
        </section>

        {/* Head office and map */}
        <FindUs id="head-office-heading" title="Head office" panelTitle="Contact details" regionalLink={false} className="bg-surface" />

        {/* Regional offices */}
        <section id="regional-offices" aria-labelledby="regions-heading" className="scroll-mt-6">
          <div className={SECTION}>
            <SectionHeading id="regions-heading" title="Regional offices" />
            <ul className={`${SECTION_BODY} grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3`}>
              {REGIONS.map((region) => {
                const offices = regional[region.id] ?? [];
                return (
                  <li key={region.id} className="flex h-full items-center gap-4 rounded-xl border border-line bg-surface p-5 shadow-xs">
                    <span
                      aria-hidden="true"
                      className="tabular flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-brand-50 font-display text-2xl leading-none text-gold-600"
                    >
                      {region.number}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className={CARD_TITLE}>
                        <span className="sr-only">Region {region.number}: </span>
                        {region.name}
                      </h3>
                      {offices.length > 0 && (
                        <ul className="mt-1 space-y-0.5 text-base leading-snug text-muted">
                          {offices.map((office) => (
                            <li key={office}>{office}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="mt-6 text-base text-muted">
              Many regional offices share space with the Ministry of Human Services and Social Security&rsquo;s local offices.
            </p>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
