import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Building2, ChevronDown, Search } from "lucide-react";
import { HelpContact } from "@/components/help/HelpContact";
import { getSession } from "@/lib/session";
import { AppShell } from "@/components/AppShell";
import { PageIntro } from "@/components/landing/PageIntro";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import { CONTAINER, SECTION_Y } from "@/components/landing/Section";
import { PROVIDER_NAV } from "@/app/applicant/nav";
import { RelatedArticles } from "@/components/articles/RelatedArticles";

export const metadata: Metadata = { title: "Help" };

/*
 * Short FAQ. Answers describe only how this portal works; no official
 * timelines, fees, phone numbers or legal steps are stated here.
 */
type Faq = { id?: string; q: string; a: React.ReactNode; provider?: boolean };

const FAQ: Faq[] = [
  {
    q: "How do I find a licensed day care?",
    a: (
      <>
        Use{" "}
        <Link href="/search" className="font-medium text-brand-700 underline underline-offset-4">
          Find a day care
        </Link>
        . Search by centre name, town or village, or choose a region.
      </>
    ),
  },
  {
    id: "choosing-a-day-care",
    q: "What should I look for in a day care?",
    a: (
      <>
        General guidance only, not the agency&rsquo;s official standards: check that the centre&rsquo;s licence is on
        display and that it is listed in{" "}
        <Link href="/search" className="font-medium text-brand-700 underline underline-offset-4">
          Find a day care
        </Link>
        , that the premises are clean and safe, that staff are trained, and that there are enough staff for the number
        of children.{" "}
        <Link href="/articles/safe-day-care-checklist" className="font-medium text-brand-700 underline underline-offset-4">
          See the checklist
        </Link>
        .
      </>
    ),
  },
  {
    provider: true,
    q: "What types of licence are there?",
    a: "Day care centre, night care centre and home-based care.",
  },
  {
    provider: true,
    q: "How do I apply for a licence?",
    a: "Create a provider account, then choose Apply for a licence. You can save a draft and finish later.",
  },
  {
    provider: true,
    q: "Which documents do I need?",
    a: "The application shows the documents for your type of care. Add each one before you submit.",
  },
  {
    provider: true,
    q: "What happens after I submit?",
    a: "Your dashboard shows each stage: review, Fire Service and public health checks, registration, assessment and the licence decision.",
  },
  {
    provider: true,
    q: "Is this the official service?",
    a: "No. This is a demonstration with sample data.",
  },
];

export default async function HelpPage() {
  const session = await getSession();
  const isProvider = session?.role === "APPLICANT";

  const faqList = (items: Faq[]) => (
      <ul className="space-y-3">
        {items.map(({ id, q, a }) => (
          <li key={q} id={id} className="scroll-mt-6">
            <details className="card group">
              <summary className="flex min-h-[3.5rem] cursor-pointer list-none items-center justify-between gap-4 px-5 py-3 text-lg font-semibold text-foreground [&::-webkit-details-marker]:hidden sm:px-6">
                {q}
                <ChevronDown
                  className="h-5 w-5 shrink-0 text-muted transition-transform group-open:rotate-180 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </summary>
              <div className="border-t border-line px-5 py-4 text-base leading-relaxed text-ink-700 sm:px-6">{a}</div>
            </details>
          </li>
        ))}
      </ul>
  );

  const publicBody = (
    <div className="w-full max-w-3xl">
      {faqList(FAQ)}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link href="/search" className="btn-primary h-12">
          <Search className="h-5 w-5" aria-hidden="true" />
          Find a day care
        </Link>
      </div>
    </div>
  );

  if (session && isProvider) {
    return (
      <AppShell session={session} brandLine="Provider Portal" nav={PROVIDER_NAV}>
        <div className="space-y-8">
          <h1 className="text-display-sm">Help</h1>
          <section aria-labelledby="licence-help" className="space-y-3">
            <h2 id="licence-help" className="text-xl font-semibold">
              Your licence application
            </h2>
            <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
              <div className="lg:col-span-2">{faqList(FAQ.filter((f) => f.provider))}</div>
              <div className="flex flex-col gap-4">
              <div className="card card-body flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700"
                  >
                    <Building2 className="h-5 w-5" />
                  </span>
                  <h3 className="text-lg font-semibold">Day care licence</h3>
                </div>
                <p className="text-base text-muted">Eligibility, documents, fees and the steps to a licence.</p>
                <Link
                  href="/services/day-care-licence"
                  className="inline-flex min-h-[3rem] items-center gap-1 font-semibold text-brand-700 hover:underline"
                >
                  Learn more <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
              <RelatedArticles topics={["provider", "licence"]} />
              </div>
            </div>
          </section>
          <HelpContact />
        </div>
      </AppShell>
    );
  }

  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <PublicHeader />
      <main id="main-content" className="flex flex-1 flex-col">
        <PageIntro id="help-heading" title="Help" />
        <section aria-labelledby="help-heading" className={`${CONTAINER} ${SECTION_Y}`}>
          {publicBody}
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
