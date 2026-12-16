import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown, FilePlus, Search } from "lucide-react";
import { getSession } from "@/lib/session";
import { AppShell } from "@/components/AppShell";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import { PROVIDER_NAV } from "@/app/applicant/nav";

export const metadata: Metadata = { title: "Help" };

/*
 * Short FAQ. Answers describe only how this portal works; no official
 * timelines, fees, phone numbers or legal steps are stated here.
 */
const FAQ: { q: string; a: React.ReactNode }[] = [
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
    q: "What types of licence are there?",
    a: "Day care centre, night care centre and home-based care.",
  },
  {
    q: "How do I apply for a licence?",
    a: "Create a provider account, then choose Apply for a licence. You can save a draft and finish later.",
  },
  {
    q: "Which documents do I need?",
    a: "The application shows the documents for your type of care. Add each one before you submit.",
  },
  {
    q: "What happens after I submit?",
    a: "Your dashboard shows each stage: review, Fire Service and public health checks, registration, assessment and the licence decision.",
  },
  {
    q: "Is this the official service?",
    a: "No. This is a demonstration with sample data.",
  },
];

export default async function HelpPage() {
  const session = await getSession();
  const isProvider = session?.role === "APPLICANT";

  const body = (
    <div className="mx-auto w-full max-w-3xl">
      <h1 className="text-display-sm">Help</h1>
      <ul className="mt-6 space-y-3">
        {FAQ.map(({ q, a }) => (
          <li key={q}>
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
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        {isProvider ? (
          <Link href="/applicant/apply" className="btn-primary h-12">
            <FilePlus className="h-5 w-5" aria-hidden="true" />
            Apply for a licence
          </Link>
        ) : (
          <Link href="/search" className="btn-primary h-12">
            <Search className="h-5 w-5" aria-hidden="true" />
            Find a day care
          </Link>
        )}
      </div>
    </div>
  );

  if (session && isProvider) {
    return (
      <AppShell session={session} brandLine="Provider Portal" nav={PROVIDER_NAV}>
        {body}
      </AppShell>
    );
  }

  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <PublicHeader />
      <main id="main-content" className="flex-1 px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        {body}
      </main>
      <PublicFooter />
    </div>
  );
}
