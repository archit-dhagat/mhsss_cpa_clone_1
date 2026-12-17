import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChevronRight, FileSearch, Search } from "lucide-react";
import { pageSession } from "@/app/regulator/_lib/session";
import { CASE_STAFF_ROLES } from "@/lib/adoption";
import { parseCaseQuery } from "@/lib/case-number";
import { humanStatus } from "@/lib/statuses";
import { ADOPTION_STATUS_LABEL, isAdoptionStatus } from "@/lib/adoption-statuses";
import { REFERRAL_STATUS_LABEL, REFERRAL_STATUS_TONE, isReferralStatus } from "@/lib/referrals";
import { PROTECTION_STATUS } from "@/lib/protection";
import { SUBSIDY_STATUS_LABEL, normaliseSubsidyStatus } from "@/lib/subsidy";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InfoTip } from "@/components/ui/InfoTip";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/StatusBadge";
import { SubsidyStatusBadge } from "@/components/subsidy/SubsidyStatusBadge";
import { CaseStatusBadge } from "../adoption/_ui";
import { caseStatusLabel } from "../enforcement/labels";
import { searchCases, type CaseHit, type Workflow } from "./search";

export const dynamic = "force-dynamic";

const WORKFLOW: Record<Workflow, { label: string; tone: BadgeTone }> = {
  LICENCE: { label: "Licence", tone: "brand" },
  SUBSIDY: { label: "Subsidy", tone: "success" },
  ADOPTION: { label: "Adoption", tone: "info" },
  FOSTER: { label: "Foster care", tone: "info" },
  REFERRAL: { label: "Referral", tone: "neutral" },
  PROTECTION: { label: "Child protection", tone: "warn" },
  COMPLIANCE: { label: "Compliance", tone: "danger" },
};

function StatusCell({ h }: { h: CaseHit }) {
  if (h.workflow === "LICENCE") return <StatusBadge status={h.status} />;
  if (h.workflow === "SUBSIDY") return <SubsidyStatusBadge status={normaliseSubsidyStatus(h.status)} />;
  if (h.workflow === "ADOPTION" || h.workflow === "FOSTER") return <CaseStatusBadge status={h.status} />;
  let tone: BadgeTone = "neutral";
  if (h.workflow === "REFERRAL" && isReferralStatus(h.status)) tone = REFERRAL_STATUS_TONE[h.status];
  if (h.workflow === "PROTECTION") tone = PROTECTION_STATUS[h.status]?.tone ?? "neutral";
  if (h.workflow === "COMPLIANCE") tone = h.status.startsWith("RESOLVED") ? "neutral" : "warn";
  return (
    <Badge tone={tone} dot>
      {statusText(h)}
    </Badge>
  );
}

function statusText(h: CaseHit): string {
  switch (h.workflow) {
    case "SUBSIDY":
      return SUBSIDY_STATUS_LABEL[normaliseSubsidyStatus(h.status)];
    case "ADOPTION":
    case "FOSTER":
      return isAdoptionStatus(h.status) ? ADOPTION_STATUS_LABEL[h.status] : humanStatus(h.status);
    case "REFERRAL":
      return isReferralStatus(h.status) ? REFERRAL_STATUS_LABEL[h.status] : humanStatus(h.status);
    case "PROTECTION":
      return PROTECTION_STATUS[h.status]?.label ?? humanStatus(h.status);
    case "COMPLIANCE":
      return caseStatusLabel(h.status);
    default:
      return humanStatus(h.status);
  }
}

export default async function CaseSearchPage({ searchParams }: { searchParams: { q?: string } }) {
  const session = await pageSession();
  if (!CASE_STAFF_ROLES.includes(session.role)) notFound();

  const raw = (searchParams.q ?? "").trim().slice(0, 40);
  const query = parseCaseQuery(raw);
  const result = query ? await searchCases(session, query) : null;
  // Outside try/catch: redirect() works by throwing.
  if (result?.exact) redirect(result.exact.href);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <h1 className="text-3xl font-semibold">Case search</h1>
        <InfoTip label="About case search">
          Every licence, subsidy, adoption, foster care, referral, child protection and compliance case has a case
          number, for example CPA-LC-2026-0007. Type all or part of it. An exact number opens the case.
        </InfoTip>
      </div>

      <form method="get" role="search" className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-end sm:p-5">
        <div className="w-full sm:max-w-md">
          <label htmlFor="q" className="label">
            Case number
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden="true" />
            <Input
              id="q"
              name="q"
              type="search"
              defaultValue={raw}
              placeholder="CPA-LC-2026-0007"
              autoComplete="off"
              spellCheck={false}
              className="pl-11 font-mono uppercase placeholder:normal-case"
              autoFocus
            />
          </div>
        </div>
        <Button type="submit" className="w-full sm:w-auto">
          <Search aria-hidden="true" /> Search
        </Button>
      </form>

      {result &&
        (result.matches.length === 0 ? (
          <EmptyState icon={<FileSearch />} title="No case found" />
        ) : (
          <section aria-labelledby="results-heading" className="space-y-3">
            <h2 id="results-heading" className="text-lg font-semibold">
              {result.matches.length} {result.matches.length === 1 ? "match" : "matches"}
            </h2>

            {/* Wide screens: table */}
            <div className="card hidden overflow-hidden md:block">
              <table className="table">
                <thead>
                  <tr>
                    <th>Case number</th>
                    <th>Workflow</th>
                    <th>Name or centre</th>
                    <th>Status</th>
                    <th>
                      <span className="sr-only">Open</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {result.matches.map((h) => (
                    <tr key={h.href}>
                      <td className="whitespace-nowrap font-mono text-sm">
                        <Link href={h.href} className="font-medium text-foreground hover:text-brand-700 hover:underline">
                          {h.caseNumber}
                        </Link>
                      </td>
                      <td>
                        <Badge tone={WORKFLOW[h.workflow].tone} size="sm">
                          {WORKFLOW[h.workflow].label}
                        </Badge>
                      </td>
                      <td>{h.name}</td>
                      <td>
                        <StatusCell h={h} />
                      </td>
                      <td className="text-right">
                        <Link
                          href={h.href}
                          className="inline-flex min-h-[3rem] items-center gap-1 font-medium text-brand-700 hover:underline"
                          aria-label={`Open ${h.caseNumber}`}
                        >
                          Open <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Phones: cards */}
            <ul className="space-y-3 md:hidden">
              {result.matches.map((h) => (
                <li key={h.href}>
                  <Link href={h.href} className="card flex items-center gap-3 px-4 py-4 active:bg-ink-50">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <p className="font-mono text-base font-semibold text-foreground">{h.caseNumber}</p>
                      <p className="text-sm text-muted">{h.name}</p>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={WORKFLOW[h.workflow].tone} size="sm">
                          {WORKFLOW[h.workflow].label}
                        </Badge>
                        <StatusCell h={h} />
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 shrink-0 text-ink-400" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
    </div>
  );
}
