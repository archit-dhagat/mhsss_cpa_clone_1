import type { Metadata } from "next";
import Link from "next/link";
import { Building2, ChevronLeft, Mail, Phone, ShieldAlert, Siren, TriangleAlert } from "lucide-react";
import { SITE_CONTENT, headOffice } from "@/components/brand/site-content";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import {
  CARD_TITLE,
  CONTAINER,
  PAGE_TITLE,
  SECTION,
  SECTION_BODY,
  SECTION_LEAD,
  SectionHeading,
} from "@/components/landing/Section";
import { CopyButton } from "@/components/ui/copy-button";
import { IconCard } from "@/components/landing/IconCard";
import { telHref, whatsAppHref } from "@/lib/phone";
import { getLicensedCentre } from "@/lib/search";
import { ReportConcernForm } from "./ReportConcernForm";

export const metadata: Metadata = { title: "Report a concern" };
export const dynamic = "force-dynamic";

/*
 * Information supplied by the CPA, shown as given. The form is a
 * demonstration only: nothing is sent or stored (see ReportConcernForm).
 */

const WHAT_TO_GIVE = [
  "The child's name, age and where they live or go to school",
  "What happened, or what you're worried about, and when",
  "The name or description of the suspected abuser, if you know it",
  "Your contact details, if you're willing to share them",
];

const OBLIGATIONS = [
  "Report any abuse you know about or suspect. Not reporting child abuse is an offence under the Protection of Children Act.",
  "Professionals who work with children, such as teachers, doctors, nurses and social workers, can be held liable if they don't report it.",
  "Give accurate information, and work with CPA officers and the police during the investigation.",
  "Don't confront the suspected abuser yourself, and don't question the child in detail.",
];

const VALUE_LINK = "underline underline-offset-4 hover:no-underline";

export default async function ReportConcernPage({ searchParams }: { searchParams: { centre?: string } }) {
  const centre = searchParams.centre ? await getLicensedCentre(searchParams.centre) : null;
  const { mhsss, cpa, police, whatsapp } = SITE_CONTENT.contact.hotlines;
  const office = headOffice();

  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <PublicHeader concernBanner={false} />
      <main id="main-content" className="flex flex-1 flex-col">
        {/* Demonstration notice: always shown, not dismissible. */}
        <div role="note" aria-label="Demonstration notice" className="border-b border-warning-200 bg-warning-50 text-warning-800">
          <div className="mx-auto flex w-full max-w-page items-start gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <p className="text-base leading-relaxed">
              <strong className="font-semibold">Demonstration only.</strong> This page is not a real reporting service.
              Reports entered here are not sent to anyone. If a child is in danger, call{" "}
              <a href={telHref(police)} className="font-semibold underline underline-offset-4">
                {police}
              </a>
              , the MHSSS hotline{" "}
              <a href={telHref(mhsss)} className="font-semibold underline underline-offset-4">
                {mhsss}
              </a>{" "}
              or the CPA after-hours hotline{" "}
              <a href={telHref(cpa)} className="font-semibold underline underline-offset-4">
                {cpa}
              </a>
              .
            </p>
          </div>
        </div>

        {/* The form comes first; hotlines beside it on wide screens. */}
        <section aria-labelledby="report-heading">
          <div className={`${CONTAINER} py-8 lg:py-12`}>
            {centre && (
              <Link
                href={`/search/${centre.id}`}
                className="-ml-2 mb-3 inline-flex min-h-[3rem] items-center gap-1 rounded-md px-2 text-base font-medium text-brand-700 hover:underline"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                {centre.name}
              </Link>
            )}
            <h1 id="report-heading" className={PAGE_TITLE}>
              Report a concern
            </h1>
            <p className={SECTION_LEAD}>Demonstration form. Nothing you enter is sent or saved.</p>
            <div className={`${SECTION_BODY} grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]`}>
              <ReportConcernForm hotlines={{ mhsss, cpa, police }} />
              {/* Other ways to report: after the form on small screens, beside it on wide ones. */}
              <aside aria-labelledby="ways-heading" className="min-w-0 lg:sticky lg:top-6">
                <h2 id="ways-heading" className="font-sans text-lg font-semibold tracking-normal text-foreground">
                  Other ways to report
                </h2>
                <ul className="mt-3 flex flex-col gap-3">
                  <IconCard
                    icon={Phone}
                    tint="solidOrange"
                    className="border-gold-200 bg-gold-50"
                    title="MHSSS 24/7 hotline"
                    value={<a href={telHref(mhsss)} className={`tabular ${VALUE_LINK}`}>{mhsss}</a>}
                    line={
                      <>
                        Free, nationwide. You can stay anonymous. WhatsApp{" "}
                        <a href={whatsAppHref(whatsapp)} className={`tabular whitespace-nowrap font-medium text-foreground ${VALUE_LINK}`}>
                          {whatsapp}
                        </a>
                      </>
                    }
                  />
                  <IconCard
                    icon={Phone}
                    title="CPA after-hours hotline"
                    value={<a href={telHref(cpa)} className={`tabular ${VALUE_LINK}`}>{cpa}</a>}
                  />
                  <IconCard
                    icon={Siren}
                    tint="red"
                    title="Police"
                    value={<a href={telHref(police)} className={`tabular ${VALUE_LINK}`}>{police}</a>}
                    line="or any police station"
                  />
                  {office.emails.length > 0 && (
                    <IconCard
                      icon={Mail}
                      title="Email"
                      value={
                        <ul className="mt-1 flex flex-col gap-1 text-base font-medium">
                          {office.emails.map((email) => {
                            const [user, domain] = email.split("@");
                            return (
                              <li key={email} className="flex items-center justify-between gap-2">
                                <a href={`mailto:${email}`} className={`min-w-0 break-words ${VALUE_LINK}`}>
                                  {user}
                                  <wbr />@{domain}
                                </a>
                                <CopyButton value={email} iconOnly ariaLabel={`Copy email address ${email}`} />
                              </li>
                            );
                          })}
                        </ul>
                      }
                    />
                  )}
                  <IconCard
                    icon={Building2}
                    title="In person"
                    value={
                      <span className="block text-base font-medium">
                        CPA Head Office
                        <br />
                        357 Lamaha &amp; East Streets, Georgetown
                      </span>
                    }
                    line="or any CPA regional office"
                  />
                </ul>
              </aside>
            </div>
          </div>
        </section>

        {/* Before you report */}
        <section aria-labelledby="before-heading" className="bg-surface">
          <div className={SECTION}>
            <SectionHeading id="before-heading" title="Before you report" />
            <div className={`${SECTION_BODY} grid grid-cols-1 gap-6 lg:grid-cols-2`}>
              <div className="card p-5 sm:p-6">
                <h3 className={CARD_TITLE}>Who it is for</h3>
                <p className="mt-2 text-base leading-relaxed text-foreground">
                  Children under 18 who are being abused, neglected or abandoned, or are at risk of it. It&rsquo;s also
                  for parents, relatives, teachers, neighbours, health workers and anyone else who is worried about a
                  child.
                </p>
              </div>
              <div className="card p-5 sm:p-6">
                <h3 className={CARD_TITLE}>Who can report</h3>
                <p className="mt-2 text-base leading-relaxed text-foreground">
                  Anyone can report, and you don&rsquo;t need proof. A child can also call to report abuse themselves.
                </p>
              </div>
              <div className="card p-5 sm:p-6">
                <h3 className={CARD_TITLE}>Documents you need</h3>
                <p className="mt-2 text-base leading-relaxed text-foreground">
                  None are needed to make a report. If you can, give:
                </p>
                <ul className="mt-3 list-disc space-y-1.5 pl-6 text-base leading-relaxed text-foreground marker:text-brand-700">
                  {WHAT_TO_GIVE.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="card p-5 sm:p-6">
                <h3 className={`${CARD_TITLE} flex items-center gap-2`}>
                  <ShieldAlert className="h-5 w-5 shrink-0 text-gold-700" aria-hidden="true" />
                  Your obligations
                </h3>
                <ul className="mt-3 list-disc space-y-1.5 pl-6 text-base leading-relaxed text-foreground marker:text-gold-700">
                  {OBLIGATIONS.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

      </main>
      <PublicFooter />
    </div>
  );
}
