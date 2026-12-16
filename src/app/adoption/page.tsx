import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, HeartHandshake, House, ListChecks, Mail, MapPin, Phone } from "lucide-react";
import { SITE_CONTENT } from "@/components/brand/site-content";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import { PHOTOS } from "@/components/landing/photos";
import { Photo } from "@/components/ui/photo";
import { WaveDivider } from "@/components/ui/WaveDivider";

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
    hover:
      "ring-1 ring-transparent hover:border-primary hover:ring-primary focus-within:border-primary focus-within:ring-primary",
    title: "Adopt a child",
    line: "Give a child a permanent family.",
    href: "/adoption/apply?type=adoption",
  },
  {
    icon: House,
    tint: "bg-gold-50 text-gold-700",
    hover:
      "ring-1 ring-transparent hover:border-gold-600 hover:ring-gold-600 focus-within:border-gold-600 focus-within:ring-gold-600",
    title: "Become a foster parent",
    line: "Care for a child in your home while they cannot live with their family.",
    href: "/adoption/apply?type=foster",
  },
] as const;

export default function AdoptionPage() {
  const steps = (SITE_CONTENT.adoptionSteps ?? []).map((s) => s.trim()).filter(Boolean);
  const phone = SITE_CONTENT.agencyPhone?.trim();
  const email = SITE_CONTENT.agencyEmail?.trim();
  const address = SITE_CONTENT.agencyAddress?.trim();
  const hasContact = Boolean(phone || email || address);

  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <PublicHeader />

      <main id="main-content" className="flex flex-1 flex-col">
        {/* Intro */}
        <div className="bg-brand-50">
          <section
            aria-labelledby="adoption-heading"
            className="mx-auto grid w-full max-w-page grid-cols-1 items-center gap-x-12 gap-y-8 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:px-8"
          >
            <div className="min-w-0">
              <h1 id="adoption-heading" className="max-w-xl text-display" style={{ fontVariationSettings: '"wght" 540' }}>
                Adoption and <span className="text-gold-600">foster care</span>
              </h1>
              <p className="mt-4 max-w-xl text-lg leading-relaxed text-ink-700 sm:text-xl">
                Every child deserves a safe and loving home.
              </p>
            </div>
            <Photo
              photo={PHOTOS.reading}
              sizes="(min-width: 1500px) 760px, (min-width: 1024px) 50vw, 100vw"
              className="aspect-[3/2] w-full rounded-2xl"
            />
          </section>
        </div>
        <WaveDivider from="--brand-50" to="--background" flip />

        {/* Two paths */}
        <section aria-labelledby="paths-heading" className="mx-auto w-full max-w-page px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <h2 id="paths-heading" className="text-display-sm">
            How would you like to help?
          </h2>
          <ul className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            {PATHS.map(({ icon: Icon, tint, hover, title, line, href }) => (
              <li
                key={title}
                className={`card flex h-full flex-col gap-4 p-6 transition-[border-color,box-shadow] duration-150 hover:shadow-md motion-reduce:transition-none ${hover}`}
              >
                <span aria-hidden="true" className={`flex h-12 w-12 items-center justify-center rounded-lg ${tint}`}>
                  <Icon className="h-6 w-6" />
                </span>
                <div>
                  <h3 className="text-xl text-foreground">{title}</h3>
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
            <div className="mx-auto w-full max-w-page px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
              <h2 id="steps-heading" className="text-display-sm">
                How it works
              </h2>
              <ol className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {steps.map((step, i) => (
                  <li key={step} className="flex min-h-[4.5rem] items-center gap-3 rounded-xl border border-line bg-background px-4 py-3">
                    <span
                      aria-hidden="true"
                      className="tabular flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-lg font-semibold text-brand-700 ring-1 ring-inset ring-brand-200"
                    >
                      {i + 1}
                    </span>
                    <span className="text-lg font-semibold leading-snug text-foreground">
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
            <div className="mx-auto w-full max-w-page px-4 py-12 sm:px-6 lg:px-8">
              <h2 id="contact-heading" className="text-display-sm">
                Contact the agency
              </h2>
              <ul className="mt-6 flex flex-col gap-3 text-lg text-foreground">
                {phone && (
                  <li className="flex items-center gap-3">
                    <Phone className="h-5 w-5 shrink-0 text-brand-700" aria-hidden="true" />
                    <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="underline underline-offset-4 hover:no-underline">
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
