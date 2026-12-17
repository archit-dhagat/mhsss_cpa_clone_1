import Link from "next/link";
import { ArrowRight, Check, FileText } from "lucide-react";
import { PageIntro } from "@/components/landing/PageIntro";
import { PHOTOS } from "@/components/landing/photos";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import { SECTION } from "@/components/landing/Section";
import { ToBeConfirmed } from "@/components/landing/ToBeConfirmed";
import { cn } from "@/lib/cn";
import { AcceptedTip } from "@/components/ui/InfoTip";
import type { Block, Section, ServiceDetail, ServiceSlug } from "@/lib/services";
import { RelatedArticles } from "@/components/articles/RelatedArticles";
import type { ArticleTopic } from "@/content/articles";
import { StickyAside } from "./StickyAside";

/*
 * One service, in two columns from lg up: what the service is (70%) and a
 * sticky panel with eligibility, how to apply, what you'll need and the
 * Apply button (30%). On phones the panel follows the first section, so
 * eligibility and Apply come early. Aside blocks are a heading and a list.
 */

const H2 = "text-2xl font-semibold leading-snug text-foreground";
const ASIDE_H2 = "text-lg font-semibold leading-snug text-foreground";

function Facts({ items }: { items: Extract<Block, { kind: "facts" }>["items"] }) {
  const big = items.every((f) => f.value.length <= 14);
  // Short figures (amounts, periods, counts) read best as one panel split by dividers.
  if (big) {
    return (
      <dl
        className={cn(
          "grid grid-cols-1 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface shadow-xs sm:divide-x sm:divide-y-0",
          items.length === 3 ? "sm:grid-cols-3" : items.length === 4 ? "sm:grid-cols-4" : "sm:grid-cols-2"
        )}
      >
        {items.map((f) => (
          <div key={f.label} className="flex flex-col gap-1 px-6 py-5">
            <dt className="text-sm font-semibold text-muted">{f.label}</dt>
            <dd className="tabular text-2xl font-semibold text-brand-800">{f.value}</dd>
            {f.line && <dd className="text-sm text-muted">{f.line}</dd>}
          </div>
        ))}
      </dl>
    );
  }
  return (
    <dl className={cn("grid grid-cols-1 gap-4", items.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2")}>
      {items.map((f) => (
        <div key={f.label} className="rounded-xl border border-line bg-surface px-5 py-4 shadow-xs">
          <dt className="text-sm font-semibold text-muted">{f.label}</dt>
          <dd className={cn("mt-1 text-foreground", big ? "tabular text-2xl font-semibold" : "text-lg font-semibold leading-snug")}>
            {f.value}
          </dd>
          {f.line && <dd className="mt-1 text-base text-muted">{f.line}</dd>}
        </div>
      ))}
    </dl>
  );
}

function Stages({ stages }: { stages: Extract<Block, { kind: "stages" }>["stages"] }) {
  const last = stages.length - 1;
  return (
    <ol className="flex flex-col">
      {stages.map((s, i) => (
        <li key={s.label} className="relative flex gap-4 pb-5 last:pb-0">
          {i < last && (
            <span aria-hidden="true" className="absolute left-[1.125rem] top-9 h-[calc(100%-2.25rem)] w-0.5 -translate-x-1/2 bg-brand-200" />
          )}
          <span
            aria-hidden="true"
            className={cn(
              "tabular relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-base font-semibold",
              i === last ? "border-brand-700 bg-brand-700 text-white" : "border-brand-600 bg-surface text-brand-700"
            )}
          >
            {i + 1}
          </span>
          <div className="min-w-0 pt-1">
            <p className="text-base font-semibold text-foreground">
              <span className="sr-only">Stage {i + 1}: </span>
              {s.label}
            </p>
            {s.line && <p className="mt-0.5 text-base text-muted">{s.line}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

function Table({ caption, columns, rows }: Extract<Block, { kind: "table" }>) {
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-xs">
      <table className="w-full text-left text-base">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-brand-50 text-sm font-semibold text-ink-700">
          <tr>
            {columns.map((c, i) => (
              <th key={c} scope="col" className={cn("px-4 py-3 sm:px-5", i > 0 && "text-right")}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]} className="border-t border-line">
              {r.map((cell, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className="px-4 py-3 font-medium text-foreground sm:px-5">
                    {cell}
                  </th>
                ) : (
                  <td key={i} className="tabular px-4 py-3 text-right text-foreground sm:px-5">
                    {cell}
                  </td>
                )
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BlockView({ block }: { block: Block }) {
  switch (block.kind) {
    case "facts":
      return <Facts items={block.items} />;
    case "stages":
      return <Stages stages={block.stages} />;
    case "table":
      return <Table {...block} />;
    case "link":
      return (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-gold-50 px-5 py-4 text-base text-foreground">
          {block.text}
          <Link href={block.href} className="inline-flex min-h-[3rem] items-center gap-1.5 font-semibold text-brand-700 underline-offset-4 hover:underline">
            {block.label}
            <ArrowRight className="h-5 w-5 shrink-0 text-gold-600" aria-hidden="true" />
          </Link>
        </p>
      );
    case "list":
      return (
        <ul className="space-y-2 text-lg text-ink-700">
          {block.items.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      );
  }
}

/** Article topics shown as "Read more" under a service, if any. */
const SERVICE_TOPICS: Partial<Record<ServiceSlug, ArticleTopic[]>> = {
  adoption: ["adoption"],
  "foster-care": ["foster"],
  "day-care-licence": ["licence", "provider"],
};

function ContentSection({ section, className }: { section: Section; className?: string }) {
  const id = `${section.id}-heading`;
  return (
    <section id={section.id} aria-labelledby={id} className={cn("min-w-0 scroll-mt-6", className)}>
      <h2 id={id} className={H2}>
        {section.title}
      </h2>
      <div className="mt-5 flex flex-col gap-5">
        {section.blocks.map((b, i) => (
          <BlockView key={i} block={b} />
        ))}
      </div>
    </section>
  );
}

function ApplyPanel({ service }: { service: ServiceDetail }) {
  const [first, ...more] = service.secondary;
  return (
    <div className="card flex flex-col overflow-hidden">
      <div className="flex flex-col gap-6 p-5 sm:p-6">
        <section aria-labelledby="eligibility">
          <h2 id="eligibility" className={cn(ASIDE_H2, "scroll-mt-6")}>
            Eligibility
          </h2>
          <ul className="mt-3 space-y-2.5">
            {service.eligibility.map((e) => (
              <li key={e} className="flex items-start gap-3 text-base text-foreground">
                <span
                  aria-hidden="true"
                  className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700"
                >
                  <Check className="h-4 w-4" />
                </span>
                {e}
              </li>
            ))}
          </ul>
          {service.eligibilityToConfirm && (
            <ToBeConfirmed className="mt-3 text-sm" label="Full eligibility rules to be confirmed by the CPA" />
          )}
        </section>

        <section aria-labelledby="how-to-apply" className="border-t border-line pt-5">
          <h2 id="how-to-apply" className={ASIDE_H2}>
            How to apply
          </h2>
          <ol className="mt-3 space-y-2">
            {service.steps.map((s, i) => (
              <li key={s} className="flex items-start gap-3 text-base text-foreground">
                <span
                  aria-hidden="true"
                  className="tabular mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-brand-200 text-sm font-semibold text-brand-700"
                >
                  {i + 1}
                </span>
                {s}
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="you-need" className="border-t border-line pt-5">
          <h2 id="you-need" className={ASIDE_H2}>
            What you&rsquo;ll need
          </h2>
          <ul className="mt-3 space-y-2">
            {service.documents.map((d) => (
              <li key={d.label} className="flex items-start gap-3 text-base text-foreground">
                <FileText className="mt-0.5 h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
                <span className="min-w-0">
                  {d.accepted ? (
                    <>
                      {d.label.slice(0, d.label.lastIndexOf(" ") + 1)}
                      {/* Last word and the "i" stay on one line, so the icon never wraps alone. */}
                      <span className="whitespace-nowrap">
                        {d.label.slice(d.label.lastIndexOf(" ") + 1)}
                        <AcceptedTip name={d.label} accepted={d.accepted} className="-my-1 ml-0.5" />
                      </span>
                    </>
                  ) : (
                    d.label
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="flex flex-col gap-3 border-t border-line bg-surface p-5 sm:p-6">
        <Link href={service.primary.href} className="btn-primary h-12 w-full px-6">
          {service.primary.label}
          <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
        </Link>
        {first && (
          <Link href={first.href} className="btn-outline h-12 w-full px-6">
            {first.label}
          </Link>
        )}
        {more.map((a) => (
          <Link
            key={a.href}
            href={a.href}
            className="inline-flex min-h-[3rem] items-center justify-center gap-1.5 rounded text-base font-semibold text-brand-700 underline-offset-4 hover:underline"
          >
            {a.label}
          </Link>
        ))}
      </div>
    </div>
  );
}

export function ServicePage({ service }: { service: ServiceDetail }) {
  const [summary, ...rest] = service.sections;
  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <PublicHeader />
      <main id="main-content" className="flex flex-1 flex-col">
        <PageIntro
          id="service-heading"
          title={service.title}
          line={service.lead}
          photo={PHOTOS[service.photo]}
          back={{ href: "/services", label: "Our services" }}
        >
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link href={service.primary.href} className="btn-primary h-12 w-full px-6 sm:w-auto">
              {service.primary.label}
              <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
            </Link>
            {service.secondary[0] && (
              <Link href={service.secondary[0].href} className="btn-outline h-12 w-full px-6 sm:w-auto">
                {service.secondary[0].label}
              </Link>
            )}
          </div>
        </PageIntro>

        <div
          className={cn(
            SECTION,
            "grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,3fr)] lg:grid-rows-[auto_1fr] lg:gap-x-12"
          )}
        >
          <ContentSection section={summary} className="lg:col-start-1 lg:row-start-1" />

          <aside aria-label={`Apply: ${service.title}`} className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <StickyAside>
              <ApplyPanel service={service} />
            </StickyAside>
          </aside>

          <div className="flex min-w-0 flex-col gap-10 lg:col-start-1 lg:row-start-2">
            {rest.map((s) => (
              <ContentSection key={s.id} section={s} />
            ))}
            {service.illustrative && <p className="text-sm text-muted">Demonstration rules, to be confirmed by the CPA.</p>}
            {SERVICE_TOPICS[service.slug] && <RelatedArticles topics={SERVICE_TOPICS[service.slug]!} />}
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
