import type { Metadata } from "next";
import Link from "next/link";
import { Flag, ShieldAlert } from "lucide-react";
import { agencyPageTitle } from "@/components/brand/brand";
import { SITE_CONTENT, confirmed, regionOffices } from "@/components/brand/site-content";
import { FindUs } from "@/components/landing/FindUs";
import { PageIntro } from "@/components/landing/PageIntro";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import { TINT } from "@/components/landing/IconCard";
import { CARD_TITLE, ICON, ICON_TILE, SECTION, SECTION_BODY, SectionHeading } from "@/components/landing/Section";
import { OfficeDetails } from "@/components/landing/RegionOffices";
import { ToBeConfirmed } from "@/components/landing/ToBeConfirmed";
import { telHref, whatsAppHref } from "@/lib/phone";
import { REGIONS } from "@/lib/guyana";

export const metadata: Metadata = { title: { absolute: agencyPageTitle("Contact us") } };

/*
 * Structure only. Every phone number, email, address and opening time comes
 * from SITE_CONTENT.contact and shows "To be confirmed by the CPA" until the
 * agency supplies it. There is no contact form: nothing is sent from here.
 */

export default function ContactPage() {
  const emergencyPhone = confirmed(SITE_CONTENT.contact.emergency.phone);
  const { cpa, whatsapp } = SITE_CONTENT.contact.hotlines;

  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <PublicHeader />
      <main id="main-content" className="flex flex-1 flex-col">
        <PageIntro id="contact-heading" title="Contact us" />

        {/* Child at risk */}
        <section aria-labelledby="emergency-heading">
          <div className={SECTION}>
            <SectionHeading id="emergency-heading" title="A child at risk" />
            <div className={`${SECTION_BODY} rounded-xl border border-gold-200 bg-gold-50 p-5 shadow-xs sm:p-6`}>
              <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex min-w-0 items-center gap-4">
                  <span aria-hidden="true" className={`${ICON_TILE} ${TINT.solidOrange}`}>
                    <ShieldAlert className={ICON} />
                  </span>
                  <div className="min-w-0">
                    <h3 className={CARD_TITLE}>Emergency and reporting</h3>
                    <p className="mt-0.5 text-base leading-snug text-muted">
                      24/7, toll-free nationwide. You can stay anonymous.
                    </p>
                  </div>
                </div>
                <Link href="/public/report-concern" className="btn-accent h-12 w-full shrink-0 px-6 lg:w-auto">
                  <Flag className="h-5 w-5" aria-hidden="true" />
                  Report a concern
                </Link>
              </div>
              {emergencyPhone ? (
                <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-4 border-t border-gold-200 pt-5 sm:grid-cols-3">
                  {[
                    { label: "Emergency hotline", value: emergencyPhone, href: telHref(emergencyPhone) },
                    { label: "WhatsApp", value: whatsapp, href: whatsAppHref(whatsapp) },
                    { label: "CPA after-hours hotline", value: `+592 ${cpa}`, href: telHref(cpa) },
                  ].map((item) => (
                    <div key={item.label} className="min-w-0">
                      <dt className="text-sm font-medium text-muted">{item.label}</dt>
                      <dd className="mt-1">
                        <a
                          href={item.href}
                          className="tabular inline-flex min-h-[2.75rem] items-center whitespace-nowrap text-2xl font-semibold leading-none text-foreground underline decoration-1 underline-offset-4 hover:no-underline"
                        >
                          {item.value}
                        </a>
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <ToBeConfirmed className="mt-5 bg-background" />
              )}
            </div>
          </div>
        </section>

        {/* Head office and map */}
        <FindUs id="head-office-heading" title="Head office" panelTitle="Contact details" regionalLink={false} className="bg-surface" />

        {/* Regional offices */}
        <section id="regional-offices" aria-labelledby="regions-heading" className="scroll-mt-6">
          <div className={SECTION}>
            <SectionHeading id="regions-heading" title="Regional offices" />
            <ul className={`${SECTION_BODY} grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3`}>
              {REGIONS.map((region) => {
                const offices = regionOffices(region.id);
                /* Region 4 has six offices: a full-width row with its own grid, so it doesn't stretch its neighbours. */
                const wide = offices.length > 4;
                return (
                  <li
                    key={region.id}
                    className={`h-full rounded-xl border border-line bg-surface p-5 shadow-xs ${wide ? "xl:col-span-3" : ""}`}
                  >
                    <div className="flex items-center gap-4">
                      <span
                        aria-hidden="true"
                        className="tabular flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-brand-50 font-display text-2xl leading-none text-gold-600"
                      >
                        {region.number}
                      </span>
                      <h3 className={`${CARD_TITLE} min-w-0`}>
                        <span className="sr-only">Region {region.number}: </span>
                        {region.name}
                      </h3>
                    </div>
                    {offices.length > 0 && (
                      <ul
                        className={
                          wide
                            ? "mt-4 grid grid-cols-1 gap-x-8 border-t border-line xl:grid-cols-3"
                            : "mt-4 divide-y divide-line border-t border-line"
                        }
                      >
                        {offices.map((office) => (
                          <li key={office.name} className={wide ? "border-b border-line py-3 last:border-b-0 last:pb-0 xl:[&:nth-last-child(-n+3)]:border-b-0 xl:[&:nth-last-child(-n+3)]:pb-0" : "py-3 last:pb-0"}>
                            <OfficeDetails office={office} siblings={offices} headingLevel="h4" />
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
