import type { Metadata } from "next";
import Link from "next/link";
import { Clock, Flag, Mail, MapPin, Phone, ShieldAlert } from "lucide-react";
import { agencyPageTitle } from "@/components/brand/brand";
import { SITE_CONTENT, confirmed, headOffice, type ContactPoint } from "@/components/brand/site-content";
import { PageIntro } from "@/components/landing/PageIntro";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import { ToBeConfirmed } from "@/components/landing/ToBeConfirmed";
import { REGIONS } from "@/lib/guyana";

export const metadata: Metadata = { title: { absolute: agencyPageTitle("Contact us") } };

/*
 * Structure only. Every phone number, email, address and opening time comes
 * from SITE_CONTENT.contact and shows "To be confirmed by the CPA" until the
 * agency supplies it. There is no contact form: nothing is sent from here.
 */

function hasAny(c: ContactPoint | null | undefined): c is ContactPoint {
  return Boolean(c && (confirmed(c.address) || confirmed(c.phone) || confirmed(c.email) || confirmed(c.hours)));
}

function ContactLines({ contact, large = false }: { contact: ContactPoint; large?: boolean }) {
  const address = confirmed(contact.address);
  const phone = confirmed(contact.phone);
  const email = confirmed(contact.email);
  const hours = confirmed(contact.hours);
  const text = large ? "text-lg" : "text-base";
  const row = `flex min-h-[3rem] items-start gap-3 py-2 ${text} text-foreground`;
  const icon = "mt-0.5 h-5 w-5 shrink-0 text-brand-700";

  return (
    <ul className="flex flex-col">
      {address && (
        <li className={row}>
          <MapPin className={icon} aria-hidden="true" />
          <span className="whitespace-pre-line">
            <span className="sr-only">Address: </span>
            {address}
          </span>
        </li>
      )}
      {phone && (
        <li className={row}>
          <Phone className={icon} aria-hidden="true" />
          <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="underline underline-offset-4 hover:no-underline">
            <span className="sr-only">Phone: </span>
            {phone}
          </a>
        </li>
      )}
      {email && (
        <li className={row}>
          <Mail className={icon} aria-hidden="true" />
          <a href={`mailto:${email}`} className="break-all underline underline-offset-4 hover:no-underline">
            <span className="sr-only">Email: </span>
            {email}
          </a>
        </li>
      )}
      {hours && (
        <li className={row}>
          <Clock className={icon} aria-hidden="true" />
          <span className="whitespace-pre-line">
            <span className="sr-only">Opening hours: </span>
            {hours}
          </span>
        </li>
      )}
    </ul>
  );
}

export default function ContactPage() {
  const office = headOffice();
  const emergencyPhone = confirmed(SITE_CONTENT.contact.emergency.phone);
  const emergencyLabel = confirmed(SITE_CONTENT.contact.emergency.label);
  const regional = SITE_CONTENT.contact.regionalOffices;

  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <PublicHeader />
      <main id="main-content" className="flex flex-1 flex-col">
        <PageIntro id="contact-heading" title="Contact us" />

        <div className="mx-auto grid w-full max-w-page grid-cols-1 gap-6 px-4 pb-12 sm:px-6 lg:grid-cols-2 lg:px-8">
          {/* Child at risk */}
          <section
            aria-labelledby="emergency-heading"
            className="flex flex-col rounded-xl border border-gold-200 bg-gold-50 p-5 sm:p-6"
          >
            <h2 id="emergency-heading" className="flex items-center gap-3 text-2xl text-foreground">
              <ShieldAlert className="h-7 w-7 shrink-0 text-gold-700" aria-hidden="true" />
              A child at risk
            </h2>
            <div className="mt-4">
              {emergencyPhone ? (
                <a
                  href={`tel:${emergencyPhone.replace(/[^+\d]/g, "")}`}
                  className="inline-flex min-h-[3.5rem] items-center gap-3 text-2xl font-semibold text-foreground underline underline-offset-4 hover:no-underline"
                >
                  <Phone className="h-6 w-6 shrink-0 text-gold-700" aria-hidden="true" />
                  {emergencyLabel && <span className="sr-only">{emergencyLabel}: </span>}
                  {emergencyPhone}
                </a>
              ) : (
                <ToBeConfirmed className="bg-background" />
              )}
              {emergencyPhone && emergencyLabel && <p className="mt-1 text-base text-ink-700">{emergencyLabel}</p>}
            </div>
            <div className="mt-auto pt-5">
              <Link href="/public/report-concern" className="btn-outline h-12 w-full bg-background sm:w-auto">
                <Flag className="h-5 w-5" aria-hidden="true" />
                Report a concern
              </Link>
            </div>
          </section>

          {/* Head office */}
          <section aria-labelledby="head-office-heading" className="card p-5 sm:p-6">
            <h2 id="head-office-heading" className="text-2xl text-foreground">
              Head office
            </h2>
            <div className="mt-3">{hasAny(office) ? <ContactLines contact={office} large /> : <ToBeConfirmed className="mt-1" />}</div>
          </section>
        </div>

        {/* Regional offices */}
        <section aria-labelledby="regions-heading" className="bg-surface">
          <div className="mx-auto w-full max-w-page px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
            <h2 id="regions-heading" className="text-display-sm">
              Regional offices
            </h2>
            <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {REGIONS.map((region) => {
                const contact = regional[region.id];
                return (
                  <li key={region.id} className="flex flex-col rounded-xl border border-line bg-background px-4 py-4 shadow-xs">
                    <h3 className="flex items-center gap-3 text-lg font-semibold text-foreground">
                      <span
                        aria-hidden="true"
                        className="tabular flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-base font-semibold text-brand-700 ring-1 ring-inset ring-brand-200"
                      >
                        {region.number}
                      </span>
                      <span>
                        <span className="sr-only">Region {region.number}: </span>
                        {region.name}
                      </span>
                    </h3>
                    <div className="mt-2 pl-[3.25rem]">
                      {hasAny(contact) ? (
                        <ContactLines contact={contact} />
                      ) : (
                        <p className="flex min-h-[2rem] items-center text-base text-muted">To be confirmed by the CPA</p>
                      )}
                    </div>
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
