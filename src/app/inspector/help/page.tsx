import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarDays, ClipboardCheck, History } from "lucide-react";
import { InfoTip } from "@/components/ui/InfoTip";
import { HelpContact } from "@/components/help/HelpContact";
import { RelatedArticles } from "@/components/articles/RelatedArticles";
import { FINDING_LEVEL, OUTCOME_LABEL, STANDARD_AREAS } from "@/lib/standards";

export const metadata: Metadata = { title: "Help" };

const ICON_TILE = "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700";

/*
 * Help for CPA inspectors. It sits inside the inspector layout, so only
 * inspectors (and administrators) can open it. Everything here describes how
 * this portal works; no official procedures or timelines are stated.
 */
export default function InspectorHelpPage() {
  const pages = [
    { href: "/inspector", label: "My assessments", icon: <ClipboardCheck className="h-5 w-5" /> },
    { href: "/inspector/schedule", label: "Schedule", icon: <CalendarDays className="h-5 w-5" /> },
    { href: "/inspector/history", label: "Completed", icon: <History className="h-5 w-5" /> },
  ];

  const steps = [
    {
      title: "Open the assessment",
      tip: "Assessments assigned to you appear under My assessments and Schedule, earliest first. Overdue ones are counted at the top of My assessments.",
    },
    {
      title: "Add findings",
      tip: (
        <>
          <p>
            Check each Minimum Standards area ({STANDARD_AREAS.length} in all). The ⓘ beside an area lists what to look
            at. Use Add finding for anything that falls short.
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              <strong>{FINDING_LEVEL.MINOR.label}</strong>: the centre can put it right.
            </li>
            <li>
              <strong>{FINDING_LEVEL.SERIOUS.label}</strong>: cannot simply be corrected.
            </li>
          </ul>
        </>
      ),
    },
    {
      title: "Record the outcome",
      tip: (
        <>
          <p>The portal suggests an outcome from your findings. You can change it before saving.</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              No findings: <strong>{OUTCOME_LABEL.PASSED}</strong>
            </li>
            <li>
              Only {FINDING_LEVEL.MINOR.label.toLowerCase()}: <strong>{OUTCOME_LABEL.PASSED_WITH_DEFICIENCIES}</strong>
            </li>
            <li>
              Any serious finding: <strong>{OUTCOME_LABEL.FAILED}</strong>
            </li>
          </ul>
          <p className="mt-2">Once recorded, the assessment moves to Completed and can no longer be edited.</p>
        </>
      ),
    },
  ];

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-semibold">Help</h1>

      <section aria-labelledby="how-heading" className="space-y-3">
        <h2 id="how-heading" className="text-xl font-semibold">
          How an assessment works
        </h2>
        <ol className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="card card-body flex items-center gap-3">
              <span aria-hidden="true" className={`${ICON_TILE} tabular text-lg font-semibold`}>
                {i + 1}
              </span>
              <h3 className="flex-1 text-lg font-semibold">{s.title}</h3>
              <InfoTip label={`About: ${s.title.toLowerCase()}`} align="end">
                {s.tip}
              </InfoTip>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="pages-heading" className="space-y-3">
        <h2 id="pages-heading" className="text-xl font-semibold">
          Your pages
        </h2>
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {pages.map((p) => (
            <li key={p.href}>
              <Link
                href={p.href}
                className="card group flex min-h-[4rem] items-center gap-3 px-5 py-3 transition-colors hover:border-brand-300"
              >
                <span aria-hidden="true" className={ICON_TILE}>
                  {p.icon}
                </span>
                <span className="flex-1 font-semibold text-foreground">{p.label}</span>
                <ArrowRight
                  className="h-5 w-5 text-brand-700 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <HelpContact />

      <RelatedArticles topics={["licence", "provider"]} title="Guidance given to providers" />
    </div>
  );
}
