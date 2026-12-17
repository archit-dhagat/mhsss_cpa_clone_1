import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { CASE_STAFF_ROLES } from "@/lib/adoption";
import { parseCaseQuery } from "@/lib/case-number";
import Link from "next/link";
import { Award, ChevronRight, MapPin, Search as SearchIcon, ScrollText, Users } from "lucide-react";
import { PageIntro } from "@/components/landing/PageIntro";
import { PublicFooter, PublicHeader } from "@/components/landing/PublicChrome";
import { RegionOffices } from "@/components/landing/RegionOffices";
import { CARD_TITLE, CONTAINER, SECTION, SECTION_TITLE } from "@/components/landing/Section";
import { RelatedArticles } from "@/components/articles/RelatedArticles";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { LICENCE_TYPES, isLicenceType, parseRegion } from "@/lib/guyana";
import {
  LICENCE_TYPE_SHORT,
  regionsWithCentreCounts,
  searchLicensedCentres,
  type CentreSearchResult,
} from "@/lib/search";

export const metadata: Metadata = { title: "Find a licensed day care" };
export const dynamic = "force-dynamic";

export default async function PublicSearch({
  searchParams,
}: {
  searchParams: { q?: string; region?: string; type?: string };
}) {
  const q = searchParams.q?.trim() ?? "";
  // CPA staff who type a case number into the header search go to case search.
  if (parseCaseQuery(q)?.exact) {
    const session = await getSession();
    if (session && CASE_STAFF_ROLES.includes(session.role)) redirect(`/regulator/cases?q=${encodeURIComponent(q)}`);
  }
  const regionParam = searchParams.region?.trim() ?? "";
  const region = regionParam ? parseRegion(regionParam) : undefined;
  const type = isLicenceType(searchParams.type) ? searchParams.type : "";

  const [regions, centres] = await Promise.all([
    regionsWithCentreCounts(),
    searchLicensedCentres({ q, region: regionParam || undefined, type: type || undefined }),
  ]);
  const filtered = Boolean(q || regionParam || type);

  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      <PublicHeader />

      <main id="main-content" className="flex flex-1 flex-col">
        <PageIntro id="search-heading" title="Find a licensed day care">

            <form
              action="/search"
              method="get"
              role="search"
              className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.4fr)_minmax(0,1fr)_auto]"
            >
              <div className="min-w-0 sm:col-span-2 lg:col-span-1">
                <label htmlFor="search-q" className="label">
                  Centre, town or village
                </label>
                <div className="relative">
                  <SearchIcon
                    className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-600"
                    aria-hidden="true"
                  />
                  <input
                    id="search-q"
                    name="q"
                    type="search"
                    defaultValue={q}
                    autoComplete="off"
                    className="input h-12 pl-11"
                  />
                </div>
              </div>
              <div className="min-w-0">
                <label htmlFor="search-region" className="label">
                  Region
                </label>
                <select
                  id="search-region"
                  name="region"
                  defaultValue={region ? String(region.number) : ""}
                  className="input h-12"
                >
                  <option value="">All regions</option>
                  {regions.map((r) => (
                    <option key={r.id} value={r.number}>
                      Region {r.number} · {r.name} ({r.centres})
                    </option>
                  ))}
                </select>
              </div>
              <div className="min-w-0">
                <label htmlFor="search-type" className="label">
                  Type of care
                </label>
                <select id="search-type" name="type" defaultValue={type} className="input h-12">
                  <option value="">All types</option>
                  {LICENCE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {LICENCE_TYPE_SHORT[t]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end sm:col-span-2 lg:col-span-1">
                <button type="submit" className="btn-accent h-12 w-full px-6 text-lg font-semibold lg:w-auto">
                  <SearchIcon className="h-5 w-5" aria-hidden="true" />
                  Search
                </button>
              </div>
            </form>
        </PageIntro>

        {region && <RegionOffices regionId={region.id} regionNumber={region.number} className={`${CONTAINER} pt-10 lg:pt-12`} />}

        <section aria-labelledby="results-heading" className={SECTION}>
          <div className="mb-8 flex min-h-[3rem] flex-wrap items-center justify-between gap-3">
            <h2 id="results-heading" className={SECTION_TITLE} aria-live="polite">
              {centres.length} licensed {centres.length === 1 ? "centre" : "centres"}
              {region ? ` in Region ${region.number}` : ""}
            </h2>
            {filtered && (
              <Link href="/search" className="btn-ghost h-12 px-4 text-brand-700">
                Clear filters
              </Link>
            )}
          </div>

          {centres.length === 0 ? (
            <EmptyState
              icon={<SearchIcon />}
              title="No licensed centres found"
              action={
                filtered ? (
                  <Link href="/search" className="btn-outline">
                    Show all centres
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {centres.map((c) => (
                <li key={c.id} className="min-w-0">
                  <CentreCard centre={c} />
                </li>
              ))}
            </ul>
          )}
          <RelatedArticles topics={["search"]} className="mt-12 max-w-2xl" />
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}

function CentreCard({ centre: c }: { centre: CentreSearchResult }) {
  const typeLabel = isLicenceType(c.licenceType) ? LICENCE_TYPE_SHORT[c.licenceType] : c.licenceTypeLabel;
  return (
    <Link
      href={`/search/${c.id}`}
      className="card group flex h-full flex-col gap-4 p-5 transition-[border-color,box-shadow] duration-150 hover:border-primary hover:shadow-md focus-visible:border-primary motion-reduce:transition-none sm:p-6"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="brand">{typeLabel}</Badge>
        {c.standing ? (
          <Badge tone={c.standing.tone} dot>
            {c.standing.label}
          </Badge>
        ) : c.licence?.provisional ? (
          <Badge tone="warn" dot>
            Provisional
          </Badge>
        ) : (
          <Badge tone="success" dot>
            Licensed
          </Badge>
        )}
        {c.centreOfExcellence && (
          <Badge tone="gold">
            <Award className="h-4 w-4" aria-hidden="true" />
            Centre of Excellence
          </Badge>
        )}
      </div>

      <div className="min-w-0">
        <h3 className={`${CARD_TITLE} group-hover:text-brand-800`}>{c.name}</h3>
        <p className="mt-1.5 flex items-start gap-2 text-base text-ink-700">
          <MapPin className="mt-1 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
          <span className="min-w-0">
            {c.city}
            {c.regionNumber != null && (
              <>
                <span aria-hidden="true"> · </span>Region {c.regionNumber}
              </>
            )}
          </span>
        </p>
      </div>

      <dl className="mt-auto grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-1.5 border-t border-line pt-4 text-base">
        <dt className="flex items-center gap-2 text-muted">
          <ScrollText className="h-4 w-4" aria-hidden="true" />
          Licence
        </dt>
        <dd className="truncate text-right font-mono text-[0.9375rem] text-foreground">{c.licence?.number ?? "—"}</dd>
        <dt className="flex items-center gap-2 text-muted">
          <Users className="h-4 w-4" aria-hidden="true" />
          Capacity
        </dt>
        <dd className="tabular text-right font-medium text-foreground">{c.capacity} children</dd>
      </dl>

      <span className="inline-flex items-center gap-1 text-base font-semibold text-brand-700">
        View centre
        <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </span>
    </Link>
  );
}
