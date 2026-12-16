import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, ShieldAlert } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { CASE_STAFF_ROLES, staffRegionWhere } from "@/lib/adoption";
import { maskName } from "@/lib/adoption-statuses";
import { PROTECTION_CATEGORY, PROTECTION_STATUS, PROTECTION_STATUSES, RISK_LEVEL } from "@/lib/protection";
import { REGIONS, regionLabel } from "@/lib/guyana";
import { fmtDate } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterChip } from "../adoption/_ui";
import { ViewOnlyBanner } from "./_banner";

export const dynamic = "force-dynamic";

export default async function ProtectionDashboard({ searchParams }: { searchParams: { status?: string } }) {
  const session = await getSession();
  if (!session || !CASE_STAFF_ROLES.includes(session.role)) notFound();
  const status = PROTECTION_STATUS[searchParams.status ?? ""] ? searchParams.status : undefined;
  const scope = staffRegionWhere(session);

  const [rows, byStatus, byRegion] = await Promise.all([
    prisma.protectionCase.findMany({ where: { ...scope, ...(status ? { status } : {}) }, orderBy: { reportedAt: "desc" } }),
    prisma.protectionCase.groupBy({ by: ["status"], where: scope, _count: { _all: true } }),
    prisma.protectionCase.groupBy({ by: ["regionId"], where: { ...scope, status: { not: "CLOSED" } }, _count: { _all: true } }),
  ]);
  const count = (s: string) => byStatus.find((g) => g.status === s)?._count._all ?? 0;
  const total = byStatus.reduce((n, g) => n + g._count._all, 0);
  const regionRows = REGIONS.filter((r) => session.role === "ADMIN" || session.regionIds.includes(r.id)).map((r) => ({
    ...r,
    open: byRegion.find((g) => g.regionId === r.id)?._count._all ?? 0,
  }));
  const maxOpen = Math.max(1, ...regionRows.map((r) => r.open));
  const scopeLine = session.role === "ADMIN" ? "All regions" : session.regionIds.map((r) => regionLabel(r)).join(", ");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-display-sm">Child protection</h1>
        <p className="mt-1 text-base text-muted">{scopeLine}</p>
      </div>
      <ViewOnlyBanner />

      <section aria-labelledby="by-status">
        <h2 id="by-status" className="sr-only">Cases by status</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {PROTECTION_STATUSES.map((s) => (
            <li key={s.value}>
              <Link
                href={`/regulator/protection?status=${s.value}`}
                className="card flex h-full min-h-[5.5rem] flex-col justify-between gap-2 px-4 py-3 transition-colors hover:border-primary"
              >
                <span className="text-[0.9375rem] font-medium text-muted">{s.label}</span>
                <span className="tabular text-[1.75rem] font-semibold leading-none text-foreground">{count(s.value)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <section className="card self-start p-5" aria-labelledby="by-region">
          <h2 id="by-region" className="mb-3 text-lg font-semibold">Open cases by region</h2>
          <ul className="space-y-3">
            {regionRows.map((r) => (
              <li key={r.id}>
                <div className="flex items-baseline justify-between gap-2 text-base">
                  <span className="text-foreground">Region {r.number}</span>
                  <span className="tabular font-semibold text-foreground">{r.open}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-ink-100" aria-hidden="true">
                  <div className="h-2 rounded-full bg-primary" style={{ width: `${(r.open / maxOpen) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="min-w-0 space-y-4" aria-labelledby="case-list">
          <h2 id="case-list" className="sr-only">Cases</h2>
          <nav aria-label="Status" className="flex flex-wrap gap-2">
            <FilterChip label="All" href="/regulator/protection" active={!status} count={total} />
            {PROTECTION_STATUSES.map((s) => (
              <FilterChip key={s.value} label={s.label} href={`/regulator/protection?status=${s.value}`} active={status === s.value} />
            ))}
          </nav>
          {rows.length === 0 ? (
            <EmptyState icon={<ShieldAlert />} title="No cases" />
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
              {rows.map((c) => {
                const st = PROTECTION_STATUS[c.status];
                const risk = RISK_LEVEL[c.riskLevel];
                return (
                  <li key={c.id}>
                    <Link href={`/regulator/protection/${c.id}`} className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-ink-50">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="text-base font-semibold text-foreground">{maskName(c.childFirstName, c.childSurname)}</span>
                          <span className="font-mono text-sm text-muted">{c.reference}</span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          {st && <Badge tone={st.tone} dot>{st.label}</Badge>}
                          {risk && <Badge tone={risk.tone}>Risk: {risk.label}</Badge>}
                          <span className="text-sm text-muted">
                            {PROTECTION_CATEGORY[c.category]?.label} · Region {c.regionId.slice(1)} · {fmtDate(c.reportedAt)}
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
                      <span className="sr-only">Open {c.reference}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
