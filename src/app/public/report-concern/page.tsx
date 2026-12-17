import type { Metadata } from "next";
import Link from "next/link";
import { Building2, ChevronLeft, ClipboardList, Mail, Megaphone, Phone, ShieldAlert, Siren, TriangleAlert, Users } from "lucide-react";
import { SITE_CONTENT, headOffice } from "@/components/brand/site-content";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import {
  CARD_TITLE,
  CONTAINER,
  ICON,
  ICON_TILE,
  PAGE_TITLE,
  SECTION,
  SECTION_BODY,
  SectionHeading,
} from "@/components/landing/Section";
import { CopyButton } from "@/components/ui/copy-button";
import { IconCard, TINT } from "@/components/landing/IconCard";
import { telHref, whatsAppHref } from "@/lib/phone";
import { getLicensedCentre } from "@/lib/search";
import { RelatedArticles } from "@/components/articles/RelatedArticles";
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

const INFO_CARD = "h-full rounded-xl border border-line bg-background p-5 shadow-xs sm:p-6";
const INFO_BODY = "max-w-[60ch] text-base leading-relaxed text-foreground";
/* One marker colour for every list on the page. */
const MARKER_NUMBER =
  "tabular flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-semibold text-brand-700";
const MARKER_DOT = "mt-[0.6875rem] h-1.5 w-1.5 shrink-0 rounded-full bg-brand-700";

/** Card header: icon tile and title on one line, vertically centred. */
function InfoHeader({ icon: Icon, tint, title }: { icon: typeof Users; tint: keyof typeof TINT; title: string }) {
  return (
    <div className="flex items-center gap-4">
      <span aria-hidden="true" className={`${ICON_TILE} ${TINT[tint]}`}>
        <Icon className={ICON} />
      </span>
      <h3 className={CARD_TITLE}>{title}</h3>
    </div>
  );
}

export default async function ReportConcernPage({ searchParams }: { searchParams: { centre?: string } }) {
  const centre = searchParams.centre ? await getLicensedCentre(searchParams.centre) : null;
  const { mhsss, cpa, police, whatsapp } = SITE_CONTENT.contact.hotlines;
  const office = headOffice();
  const [primaryEmail, otherEmail] = office.emails;

  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <PublicHeader concernBanner={false} />
      <main id="main-content" className="flex flex-1 flex-col">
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
            <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <div className="flex min-w-0 flex-col gap-4">
                {/* Demonstration notice: always shown, not dismissible. White on danger-700 is about 8:1 in both themes. */}
                <div role="note" aria-label="Demonstration notice" className="flex items-start gap-3 rounded-xl bg-danger-700 p-4 text-paper sm:p-5">
                  <TriangleAlert className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
                  <p className="text-base leading-relaxed">
                    <strong className="font-bold">Demonstration only.</strong> This is not a real reporting service.
                    Reports entered here are not sent to anyone. If a child is in danger, call{" "}
                    <a href={telHref(police)} className="tabular font-semibold underline underline-offset-4 focus-visible:outline-paper">
                      {police}
                    </a>
                    , the MHSSS hotline{" "}
                    <a href={telHref(mhsss)} className="tabular font-semibold underline underline-offset-4 focus-visible:outline-paper">
                      {mhsss}
                    </a>{" "}
                    or the CPA after-hours hotline{" "}
                    <a href={telHref(cpa)} className="tabular font-semibold underline underline-offset-4 focus-visible:outline-paper">
                      {cpa}
                    </a>
                    .
                  </p>
                </div>
                <ReportConcernForm hotlines={{ mhsss, cpa, police }} />
              </div>
              {/* Other ways to report: after the form on small screens, beside it on wide ones. */}
              <aside aria-labelledby="ways-heading" className="min-w-0">
                <h2 id="ways-heading" className="font-sans text-lg font-semibold tracking-normal text-foreground">
                  Other ways to report
                </h2>
                {/* auto-rows-fr: every tile takes the tallest tile's height. */}
                <ul className="mt-3 grid auto-rows-fr grid-cols-1 gap-3">
                  <IconCard
                    icon={Phone}
                    tint="solidOrange"
                    className="border-gold-200 bg-gold-50"
                    title="MHSSS 24/7 hotline"
                    value={<a href={telHref(mhsss)} className={`tabular ${VALUE_LINK}`}>{mhsss}</a>}
                    line={
                      <>
                        Free and anonymous <span aria-hidden="true">·</span> WhatsApp{" "}
                        <a href={whatsAppHref(whatsapp)} className={`tabular whitespace-nowrap ${VALUE_LINK}`}>
                          {whatsapp}
                        </a>
                      </>
                    }
                  />
                  <IconCard
                    icon={Phone}
                    title="CPA after-hours hotline"
                    value={<a href={telHref(cpa)} className={`tabular ${VALUE_LINK}`}>{cpa}</a>}
                    line="Call the CPA directly"
                  />
                  <IconCard
                    icon={Siren}
                    tint="red"
                    title="Police"
                    value={<a href={telHref(police)} className={`tabular ${VALUE_LINK}`}>{police}</a>}
                    line="or any police station"
                  />
                  {primaryEmail && (
                    <IconCard
                      icon={Mail}
                      title="Email"
                      value={
                        <a href={`mailto:${primaryEmail}`} className={`block break-words text-base ${VALUE_LINK}`}>
                          {primaryEmail.split("@")[0]}
                          <wbr />@{primaryEmail.split("@")[1]}
                        </a>
                      }
                      line={
                        otherEmail ? (
                          <>
                            or{" "}
                            <a href={`mailto:${otherEmail}`} className={`break-words ${VALUE_LINK}`}>
                              {otherEmail.split("@")[0]}
                              <wbr />@{otherEmail.split("@")[1]}
                            </a>
                          </>
                        ) : undefined
                      }
                      action={<CopyButton value={primaryEmail} iconOnly ariaLabel={`Copy email address ${primaryEmail}`} />}
                    />
                  )}
                  <IconCard
                    icon={Building2}
                    title="In person"
                    value={<span className="block text-base">357 Lamaha &amp; East Streets, Georgetown</span>}
                    line="CPA head office, or any regional office"
                  />
                </ul>
              </aside>
            </div>
          </div>
        </section>

        {/* Before you report */}
        <section aria-labelledby="before-heading" className="bg-surface">
          <div className={SECTION}>
            <SectionHeading id="before-heading" title="Before you report" lead="Who the service is for, and what helps us act quickly." />
            <div className={`${SECTION_BODY} grid grid-cols-1 gap-4 lg:grid-cols-2`}>
              <div className={INFO_CARD}>
                <InfoHeader icon={Users} tint="green" title="Who it is for" />
                <p className={`${INFO_BODY} mt-4`}>
                  Children under 18 who are being abused, neglected or abandoned, or are at risk of it. It&rsquo;s also
                  for parents, relatives, teachers, neighbours, health workers and anyone else who is worried about a
                  child.
                </p>
              </div>
              <div className={INFO_CARD}>
                <InfoHeader icon={Megaphone} tint="green" title="Who can report" />
                <p className={`${INFO_BODY} mt-4`}>
                  <strong className="font-semibold">Anyone can report, and you don&rsquo;t need proof.</strong> A child can
                  also call to report abuse themselves.
                </p>
              </div>

              <div className={`${INFO_CARD} lg:col-span-2`}>
                <InfoHeader icon={ClipboardList} tint="green" title="What to tell us" />
                <p className={`${INFO_BODY} mt-4`}>None are needed to make a report. If you can, give:</p>
                <ol className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                  {WHAT_TO_GIVE.map((item, i) => (
                    <li key={item} className="flex items-start gap-3 rounded-lg bg-surface p-3 sm:p-4">
                      <span aria-hidden="true" className={MARKER_NUMBER}>
                        {i + 1}
                      </span>
                      <span className={INFO_BODY}>{item}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="h-full rounded-xl border border-warning-200 bg-warning-50 p-5 shadow-xs sm:p-6 lg:col-span-2">
                <InfoHeader icon={ShieldAlert} tint="orange" title="Your obligations" />
                <ul className="mt-4 grid grid-cols-1 gap-x-8 gap-y-3 lg:grid-cols-2">
                  {OBLIGATIONS.map((item, i) => (
                    <li key={item} className="flex items-start gap-3">
                      <span aria-hidden="true" className={MARKER_DOT} />
                      <span className={INFO_BODY}>
                        {i === 0 ? (
                          <>
                            {item.split(". ")[0]}. <strong className="font-semibold">{item.split(". ").slice(1).join(". ")}</strong>
                          </>
                        ) : (
                          item
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <RelatedArticles topics={["report"]} className="mt-4 bg-background lg:w-[calc(50%-0.5rem)]" />
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
