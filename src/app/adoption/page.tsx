import { telHref } from "@/lib/phone";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ClipboardCheck, HeartHandshake, House, ListChecks, Mail, MapPin, Phone } from "lucide-react";
import { SITE_CONTENT, headOffice } from "@/components/brand/site-content";
import { PageIntro } from "@/components/landing/PageIntro";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import { CARD_HOVER_GREEN, CARD_HOVER_ORANGE, CARD_TITLE, ICON, ICON_TILE, SECTION, SECTION_BODY, SectionHeading } from "@/components/landing/Section";
import { PHOTOS } from "@/components/landing/photos";
import { ADOPTION_STAGES, FOSTER_STAGES } from "@/lib/adoption-statuses";

export const metadata: Metadata = { title: "Adoption and foster care" };

/*
 * Public entry point for adoption and foster care.
 * Only general facts and what this portal actually does are written here:
 * no fees, ages, allowances, timelines or eligibility rules (not confirmed
 * by the CPA). The stages are the ones the applicant tracker shows; the
 * checklist is what the application form asks for. Contact details render
 * only when supplied.
 */

const PATHS = [
  {
    id: "adopt",
    icon: HeartHandshake,
    tint: "bg-brand-50 text-brand-700",
    hover: CARD_HOVER_GREEN,
    target: "target:border-primary target:ring-2 target:ring-primary",
    title: "Adopt a child",
    line: "Give a child a permanent family.",
    href: "/adoption/apply?type=adoption",
  },
  {
    id: "foster",
    icon: House,
    tint: "bg-gold-50 text-gold-700",
    hover: CARD_HOVER_ORANGE,
    target: "target:border-gold-600 target:ring-2 target:ring-gold-600",
    title: "Become a foster parent",
    line: "Care for a child in your home while they cannot live with their family.",
    href: "/adoption/apply?type=foster",
  },
] as const;

/** Adoption vs foster care: general facts only, plus what the CPA does in each. */
const COMPARISON: { row: string; adoption: string; foster: string }[] = [
  { row: "How long", adoption: "Permanent", foster: "Temporary, until the child can return home or another plan is made" },
  {
    row: "Legal parent",
    adoption: "You become the child's legal parent through a court adoption order",
    foster: "The child remains in the care of the State through the CPA",
  },
  { row: "Birth family", adoption: "Legal ties with the birth parents end", foster: "Contact with the birth family often continues" },
  {
    row: "The CPA's role",
    adoption: "Assesses you and prepares your case for the Adoption Board and the court",
    foster: "Assesses and approves you, then stays involved while a child is in your care",
  },
  { row: "Ends with", adoption: "Adoption order from the court", foster: "Approval and registration as a foster carer" },
];

/** What the application form asks for (see adoption/apply/AdoptionWizard). */
const NEEDS = [
  "Details of each applicant: you, and your spouse or partner if you apply together",
  "Two references, not related to you",
  "A medical certificate (Form B) from a doctor for each applicant",
  "For adoption: each child's details as on the birth certificate, and a medical certificate for each child",
  "What you know about the child's birth parents, if anything",
];

const COLS = [
  { key: "adoption", label: "Adoption", dot: "bg-brand-600" },
  { key: "foster", label: "Foster care", dot: "bg-gold-600" },
] as const;

function ColLabel({ label, dot }: { label: string; dot: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${dot}`} />
      {label}
    </span>
  );
}

function Stepper({ title, dot, stages }: { title: string; dot: string; stages: { id: string; label: string }[] }) {
  const headingId = `stages-${title.toLowerCase().replace(/\s+/g, "-")}`;
  return (
    <section aria-labelledby={headingId} className="card p-6">
      <h3 id={headingId} className={CARD_TITLE}>
        <ColLabel label={title} dot={dot} />
      </h3>
      <ol className="mt-4 flex flex-col">
        {stages.map((s, i) => (
          <li key={s.id} className="relative flex items-center gap-3 pb-4 last:pb-0">
            {i < stages.length - 1 && (
              <span aria-hidden="true" className="absolute left-4 top-8 h-[calc(100%-2rem)] w-px -translate-x-1/2 bg-line" />
            )}
            <span
              aria-hidden="true"
              className="tabular relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface text-sm font-semibold text-foreground ring-1 ring-inset ring-line"
            >
              {i + 1}
            </span>
            <span className="text-base text-foreground">
              <span className="sr-only">Stage {i + 1}: </span>
              {s.label}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function AdoptionPage() {
  const steps = (SITE_CONTENT.adoptionSteps ?? []).map((s) => s.trim()).filter(Boolean);
  const { phones, emails, address } = headOffice();
  const phone = phones[0] ?? null;
  const email = emails[0] ?? null;
  const hasContact = Boolean(phone || email || address);

  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <PublicHeader />

      <main id="main-content" className="flex flex-1 flex-col">
        <PageIntro
          id="adoption-heading"
          title={
            <>
              Adoption and <span className="text-gold-600">foster care</span>
            </>
          }
          line="Every child deserves a safe and loving home."
          photo={PHOTOS.reading}
        />

        {/* Two paths */}
        <section aria-labelledby="paths-heading" className={SECTION}>
          <SectionHeading id="paths-heading" title="How would you like to help?" />
          <ul className={`${SECTION_BODY} grid grid-cols-1 gap-6 md:grid-cols-2`}>
            {PATHS.map(({ id, icon: Icon, tint, hover, target, title, line, href }) => (
              <li
                key={id}
                id={id}
                className={`card flex h-full scroll-mt-24 flex-col gap-4 p-6 transition-[border-color,box-shadow] duration-150 hover:shadow-md motion-reduce:transition-none ${hover} ${target}`}
              >
                <span aria-hidden="true" className={`${ICON_TILE} ${tint}`}>
                  <Icon className={ICON} />
                </span>
                <div>
                  <h3 className={CARD_TITLE}>{title}</h3>
                  <p className="mt-1 text-base text-muted">{line}</p>
                </div>
                <div className="mt-auto pt-2">
                  <Link href={href} className="btn-primary w-full sm:w-auto">
                    Start an application
                    <ArrowRight className="h-5 w-5" aria-hidden="true" />
                  </Link>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-base text-muted">You need a free family account to apply. You can sign in or create one when you start.</p>
          <Link href="/adoption/track" className="btn-outline mt-6 w-full sm:w-auto">
            <ListChecks className="h-5 w-5" aria-hidden="true" />
            Track my application
          </Link>
        </section>

        {/* Adoption or foster care: the differences */}
        <section aria-labelledby="compare-heading" className="bg-surface">
          <div className={SECTION}>
            <SectionHeading id="compare-heading" title="Adoption or foster care?" />

            {/* Desktop: table with row headers */}
            <div className={`${SECTION_BODY} hidden overflow-hidden rounded-xl border border-line bg-background lg:block`}>
              <table className="w-full table-fixed text-left">
                <caption className="sr-only">Differences between adoption and foster care</caption>
                <colgroup>
                  <col className="w-1/5" />
                  <col />
                  <col />
                </colgroup>
                <thead>
                  <tr className="border-b border-line">
                    <td className="px-6 py-4" />
                    {COLS.map((c) => (
                      <th key={c.key} scope="col" className="px-6 py-4 text-lg font-semibold text-foreground">
                        <ColLabel label={c.label} dot={c.dot} />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON.map((r) => (
                    <tr key={r.row} className="border-b border-line last:border-b-0">
                      <th scope="row" className="px-6 py-4 align-top text-base font-semibold text-foreground">
                        {r.row}
                      </th>
                      <td className="px-6 py-4 align-top text-base text-foreground">{r.adoption}</td>
                      <td className="px-6 py-4 align-top text-base text-foreground">{r.foster}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Phones and tablets: one card per difference */}
            <ul className={`${SECTION_BODY} grid grid-cols-1 gap-4 md:grid-cols-2 lg:hidden`}>
              {COMPARISON.map((r) => (
                <li key={r.row} className="rounded-xl border border-line bg-background p-5">
                  <h3 className={CARD_TITLE}>{r.row}</h3>
                  <dl className="mt-3 flex flex-col gap-3">
                    {COLS.map((c) => (
                      <div key={c.key}>
                        <dt className="text-sm font-semibold text-muted">
                          <ColLabel label={c.label} dot={c.dot} />
                        </dt>
                        <dd className="mt-0.5 pl-[1.125rem] text-base text-foreground">{r[c.key]}</dd>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* What happens after you apply: the tracker's stages */}
        <section aria-labelledby="stages-heading" className={SECTION}>
          <SectionHeading id="stages-heading" title="What happens after you apply" />
          <div className={`${SECTION_BODY} grid grid-cols-1 gap-6 md:grid-cols-2`}>
            <Stepper title="Adoption" dot="bg-brand-600" stages={ADOPTION_STAGES} />
            <Stepper title="Foster care" dot="bg-gold-600" stages={FOSTER_STAGES} />
          </div>
          <p className="mt-4 text-base text-muted">These are the stages you&rsquo;ll see when you track your application.</p>

          {/* Agency-approved steps, shown only when supplied (SITE_CONTENT.adoptionSteps). */}
          {steps.length > 0 && (
            <ol className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step, i) => (
                <li key={step} className="flex min-h-[4.5rem] items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3">
                  <span
                    aria-hidden="true"
                    className="tabular flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-lg font-semibold text-brand-700 ring-1 ring-inset ring-brand-200"
                  >
                    {i + 1}
                  </span>
                  <span className={CARD_TITLE}>
                    <span className="sr-only">Step {i + 1}: </span>
                    {step}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* What you'll need: what the application form asks for */}
        <section aria-labelledby="needs-heading" className="bg-surface">
          <div className={SECTION}>
            <SectionHeading id="needs-heading" title="What you&rsquo;ll need" />
            <div className={`${SECTION_BODY} flex max-w-3xl items-start gap-4 rounded-xl border border-line bg-background p-5 shadow-xs`}>
              <span aria-hidden="true" className={`${ICON_TILE} bg-brand-50 text-brand-700`}>
                <ClipboardCheck className={ICON} />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className={CARD_TITLE}>For your application</h3>
                <ul className="mt-3 flex flex-col gap-2">
                  {NEEDS.map((n) => (
                    <li key={n} className="flex items-start gap-2 text-base text-foreground">
                      <span aria-hidden="true" className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" />
                      {n}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Contact: each line renders only when the agency has supplied it. */}
        {hasContact && (
          <section aria-labelledby="contact-heading" className="bg-gold-50">
            <div className={SECTION}>
              <SectionHeading id="contact-heading" title="Contact the agency" />
              <ul className={`${SECTION_BODY} flex flex-col gap-3 text-lg text-foreground`}>
                {phone && (
                  <li className="flex items-center gap-3">
                    <Phone className="h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
                    <a href={telHref(phone)} className="underline underline-offset-4 hover:no-underline">
                      {phone}
                    </a>
                  </li>
                )}
                {email && (
                  <li className="flex items-center gap-3">
                    <Mail className="h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
                    <a href={`mailto:${email}`} className="underline underline-offset-4 hover:no-underline">
                      {email}
                    </a>
                  </li>
                )}
                {address && (
                  <li className="flex items-start gap-3">
                    <MapPin className="mt-1 h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
                    <span className="whitespace-pre-line">{address}</span>
                  </li>
                )}
              </ul>
            </div>
          </section>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
