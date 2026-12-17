import { telHref } from "@/lib/phone";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, HeartHandshake, House, ListChecks, Mail, MapPin, Phone } from "lucide-react";
import { SITE_CONTENT, headOffice } from "@/components/brand/site-content";
import { PageIntro } from "@/components/landing/PageIntro";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import { CARD_HOVER_GREEN, CARD_HOVER_ORANGE, CARD_TITLE, ICON, ICON_TILE, SECTION, SECTION_BODY, SectionHeading } from "@/components/landing/Section";
import { PHOTOS } from "@/components/landing/photos";

export const metadata: Metadata = { title: "Adoption and foster care" };

/*
 * Public entry point for adoption and foster care.
 * The legal process, eligibility and stages are NOT written here: they come
 * from the agency through SITE_CONTENT.adoptionSteps and render only when
 * supplied. Contact details likewise render only when supplied.
 */

const PATHS = [
  {
    icon: HeartHandshake,
    tint: "bg-brand-50 text-brand-700",
    hover: CARD_HOVER_GREEN,
    title: "Adopt a child",
    line: "Give a child a permanent family.",
    href: "/adoption/apply?type=adoption",
  },
  {
    icon: House,
    tint: "bg-gold-50 text-gold-700",
    hover: CARD_HOVER_ORANGE,
    title: "Become a foster parent",
    line: "Care for a child in your home while they cannot live with their family.",
    href: "/adoption/apply?type=foster",
  },
] as const;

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
            {PATHS.map(({ icon: Icon, tint, hover, title, line, href }) => (
              <li
                key={title}
                className={`card flex h-full flex-col gap-4 p-6 transition-[border-color,box-shadow] duration-150 hover:shadow-md motion-reduce:transition-none ${hover}`}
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
                    Register your interest
                    <ArrowRight className="h-5 w-5" aria-hidden="true" />
                  </Link>
                </div>
              </li>
            ))}
          </ul>
          <Link href="/adoption/track" className="btn-outline mt-6 w-full sm:w-auto">
            <ListChecks className="h-5 w-5" aria-hidden="true" />
            Track my application
          </Link>
        </section>

        {/* How it works: filled only from the agency's approved steps (SITE_CONTENT.adoptionSteps). */}
        {steps.length > 0 && (
          <section aria-labelledby="steps-heading" className="bg-surface">
            <div className={SECTION}>
              <SectionHeading id="steps-heading" title="How it works" />
              <ol className={`${SECTION_BODY} grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4`}>
                {steps.map((step, i) => (
                  <li key={step} className="flex min-h-[4.5rem] items-center gap-3 rounded-xl border border-line bg-background px-4 py-3">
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
            </div>
          </section>
        )}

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
