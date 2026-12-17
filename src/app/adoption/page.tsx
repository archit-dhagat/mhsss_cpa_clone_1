import { telHref } from "@/lib/phone";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Baby,
  ContactRound,
  HeartHandshake,
  House,
  ListChecks,
  Mail,
  MapPin,
  Phone,
  Stethoscope,
  UserRound,
  UsersRound,
} from "lucide-react";
import { SITE_CONTENT, headOffice } from "@/components/brand/site-content";
import { IconCard } from "@/components/landing/IconCard";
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
    more: "/services/adoption",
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
    more: "/services/foster-care",
  },
] as const;

/** Adoption vs foster care: general facts only, plus what the CPA does in each. */
const COMPARE = [
  {
    key: "adoption",
    label: "Adoption",
    icon: HeartHandshake,
    band: "bg-brand-50",
    tile: "bg-surface text-brand-700 ring-1 ring-inset ring-brand-200",
    word: "text-brand-700",
    howLong: "Permanent",
    qualifier: "Give a child a permanent family.",
    rows: [
      { row: "Legal parent", value: "You become the child's legal parent through a court adoption order" },
      { row: "Birth family", value: "Legal ties with the birth parents end" },
      { row: "The CPA's role", value: "Assesses you and prepares your case for the Adoption Board and the court" },
      { row: "Ends with", value: "Adoption order from the court" },
    ],
  },
  {
    key: "foster",
    label: "Foster care",
    icon: House,
    band: "bg-gold-50",
    tile: "bg-surface text-gold-700 ring-1 ring-inset ring-gold-200",
    word: "text-gold-700",
    howLong: "Temporary",
    qualifier: "Until the child can return home or another plan is made.",
    rows: [
      { row: "Legal parent", value: "The child remains in the care of the State through the CPA" },
      { row: "Birth family", value: "Contact with the birth family often continues" },
      { row: "The CPA's role", value: "Assesses and approves you, then stays involved while a child is in your care" },
      { row: "Ends with", value: "Approval and registration as a foster carer" },
    ],
  },
] as const;

/** What the application form asks for (see adoption/apply/AdoptionWizard). */
const NEEDS = [
  { icon: UserRound, title: "Applicant details", line: "You, and your spouse or partner if you apply together", adoptionOnly: false },
  { icon: ContactRound, title: "Two references", line: "Not related to you", adoptionOnly: false },
  { icon: Stethoscope, title: "Medical fitness proof", line: "Form B from a doctor, for each applicant", adoptionOnly: false },
  {
    icon: Baby,
    title: "Child's details",
    line: "As on the birth certificate, with a medical certificate for each child",
    adoptionOnly: true,
  },
  { icon: UsersRound, title: "Birth parents", line: "What you know about the child's birth parents, if anything", adoptionOnly: false },
] as const;

const STEPPERS = [
  {
    title: "Adoption",
    dot: "bg-brand-600",
    stages: ADOPTION_STAGES,
    ring: "border-brand-600 text-brand-700",
    final: "border-brand-700 bg-brand-700 text-white",
    line: "bg-brand-200",
  },
  {
    title: "Foster care",
    dot: "bg-gold-600",
    stages: FOSTER_STAGES,
    ring: "border-gold-600 text-gold-700",
    final: "border-gold-600 bg-gold-600 text-[rgb(var(--on-gold))]",
    line: "bg-gold-200",
  },
] as const;

function ColLabel({ label, dot }: { label: string; dot: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${dot}`} />
      {label}
    </span>
  );
}

/**
 * One path's stages: vertical on phones and tablets, a horizontal stepper
 * from lg up. The last stage is the outcome, so its circle is filled.
 */
function Stepper({ title, dot, stages, ring, final, line }: (typeof STEPPERS)[number]) {
  const headingId = `stages-${title.toLowerCase().replace(/\s+/g, "-")}`;
  const last = stages.length - 1;
  return (
    <section
      aria-labelledby={headingId}
      className="grid grid-cols-1 gap-5 rounded-xl border border-line bg-surface p-6 shadow-xs lg:grid-cols-[9rem_1fr] lg:items-start lg:gap-8 lg:px-8 lg:py-7"
    >
      <h3 id={headingId} className={`${CARD_TITLE} lg:pt-1`}>
        <ColLabel label={title} dot={dot} />
      </h3>
      <ol className="flex flex-col lg:flex-row">
        {stages.map((s, i) => (
          <li
            key={s.id}
            className="relative flex items-center gap-4 pb-5 last:pb-0 lg:flex-1 lg:flex-col lg:items-center lg:gap-3 lg:pb-0 lg:text-center"
          >
            {i < last && (
              <span
                aria-hidden="true"
                className={`absolute left-[1.125rem] top-9 h-[calc(100%-2.25rem)] w-0.5 -translate-x-1/2 lg:left-1/2 lg:top-[1.125rem] lg:h-0.5 lg:w-full lg:translate-x-0 lg:-translate-y-1/2 ${line}`}
              />
            )}
            <span
              aria-hidden="true"
              className={`tabular relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-base font-semibold ${
                i === last ? final : `bg-surface ${ring}`
              }`}
            >
              {i + 1}
            </span>
            <span className={`text-base text-balance lg:max-w-[9rem] ${i === last ? "font-semibold text-foreground" : "text-foreground"}`}>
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
            {PATHS.map(({ id, icon: Icon, tint, hover, target, title, line, href, more }) => (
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
                <div className="mt-auto flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap">
                  <Link href={href} className="btn-primary w-full sm:w-auto">
                    Start an application
                    <ArrowRight className="h-5 w-5" aria-hidden="true" />
                  </Link>
                  <Link href={more} className="btn-outline w-full sm:w-auto">
                    Learn more
                    <span className="sr-only"> about {title.toLowerCase()}</span>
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

        {/* Adoption or foster care: the differences. Rows line up across the two cards (subgrid). */}
        <section aria-labelledby="compare-heading" className="bg-surface">
          <div className={SECTION}>
            <SectionHeading id="compare-heading" title="Adoption or foster care?" />
            <div className={`${SECTION_BODY} grid grid-cols-1 gap-x-6 gap-y-6 md:grid-cols-2 md:gap-y-0`}>
              {COMPARE.map(({ key, label, icon: Icon, band, tile, word, howLong, qualifier, rows }) => (
                <article
                  key={key}
                  aria-labelledby={`compare-${key}`}
                  className="row-span-5 grid grid-rows-subgrid gap-0 overflow-hidden rounded-xl border border-line bg-surface shadow-sm"
                >
                  <header className={`border-b border-line px-6 py-6 lg:px-8 ${band}`}>
                    <div className="flex items-center gap-3">
                      <span aria-hidden="true" className={`${ICON_TILE} ${tile}`}>
                        <Icon className={ICON} />
                      </span>
                      <h3 id={`compare-${key}`} className="text-xl font-semibold text-foreground">
                        {label}
                      </h3>
                    </div>
                    <p className="mt-6 text-sm font-semibold uppercase tracking-wide text-muted">How long</p>
                    <p className={`mt-1 text-display-sm font-semibold ${word}`}>{howLong}</p>
                    <p className="mt-2 max-w-md text-base text-muted">{qualifier}</p>
                  </header>
                  <dl className="row-span-4 grid grid-rows-subgrid">
                    {rows.map((r) => (
                      <div key={r.row} className="border-b border-line px-6 py-5 last:border-b-0 lg:px-8">
                        <dt className="text-sm font-semibold text-muted">{r.row}</dt>
                        <dd className="mt-1 text-base text-foreground">{r.value}</dd>
                      </div>
                    ))}
                  </dl>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* What happens after you apply: the tracker's stages */}
        <section aria-labelledby="stages-heading" className={SECTION}>
          <SectionHeading id="stages-heading" title="What happens after you apply" />
          <div className={`${SECTION_BODY} flex flex-col gap-6`}>
            {STEPPERS.map((s) => (
              <Stepper key={s.title} {...s} />
            ))}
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
            <SectionHeading id="needs-heading" title="What you&rsquo;ll need" lead="The application form asks for these details." />
            <ul className={`${SECTION_BODY} grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-6`}>
              {NEEDS.map(({ icon, title, line, adoptionOnly }) => (
                <IconCard
                  key={title}
                  icon={icon}
                  tint="green"
                  className="items-start shadow-sm"
                  title={
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      {title}
                      {adoptionOnly && <span className="badge-brand">Adoption only</span>}
                    </span>
                  }
                  line={line}
                />
              ))}
            </ul>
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
