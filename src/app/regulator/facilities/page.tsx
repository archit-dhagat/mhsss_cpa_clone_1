import Link from "next/link";
import { pageSession } from "@/app/regulator/_lib/session";
import { prisma } from "@/lib/db";
import { facilityScope } from "@/lib/scope";
import { findRegion, licenceTypeLabel } from "@/lib/guyana";
import { fmtDate, fmtMoney } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/badge";
import { LicenceBadge } from "@/components/staff/LicenceBadge";
import { RecordList } from "@/components/staff/RecordList";
import { OPEN_RESTRICTING_ENFORCEMENT_WHERE } from "@/lib/licence-status";
import {
  CENTRE_FILTERS,
  CENTRE_FILTER_LABEL,
  countCentresByFilter,
  currentLicence,
  matchesCentreFilter,
  parseCentreFilter,
} from "@/lib/centre-filters";

export const dynamic = "force-dynamic";

export default async function CentresPage({ searchParams }: { searchParams: { filter?: string | string[] } }) {
  const session = await pageSession();
  const filter = parseCentreFilter(searchParams.filter);
  const now = new Date();

  const facilities = await prisma.facility.findMany({
    where: facilityScope(session),
    orderBy: { name: "asc" },
    include: {
      licenses: { orderBy: { issuedAt: "desc" } },
      adverseActions: { where: OPEN_RESTRICTING_ENFORCEMENT_WHERE, select: { actionType: true, status: true, resolvedAt: true } },
    },
  });
  const centres = facilities.map((f) => ({ ...f, licence: currentLicence(f.licenses) }));

  // Centres without a licence open their latest application, if any.
  const unlicensedIds = centres.filter((c) => !c.licence).map((c) => c.id);
  const latestApps = unlicensedIds.length
    ? await prisma.application.findMany({
        where: { facilityId: { in: unlicensedIds } },
        orderBy: { createdAt: "desc" },
        distinct: ["facilityId"],
        select: { id: true, facilityId: true },
      })
    : [];
  const appByFacility = new Map(latestApps.map((a) => [a.facilityId, a.id]));

  const counts = countCentresByFilter(centres, now);
  const visible = centres.filter((c) => matchesCentreFilter(c, filter, now));

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Centres</h1>

      <nav aria-label="Filter centres" className="border-b border-line">
        <div className="-mb-px flex gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {CENTRE_FILTERS.map((key) => {
            const active = key === filter;
            return (
              <Link
                key={key}
                href={key === "all" ? "/regulator/facilities" : `/regulator/facilities?filter=${key}`}
                aria-current={active ? "page" : undefined}
                data-testid={`filter-${key}`}
                className={cn(
                  "inline-flex min-h-[2.75rem] shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-3 text-[0.9375rem] font-medium transition-[color,border-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus",
                  active ? "border-primary text-brand-700" : "border-transparent text-muted hover:border-line-strong hover:text-foreground",
                )}
              >
                {CENTRE_FILTER_LABEL[key]}
                <span
                  className={cn(
                    "tabular min-w-[1.5rem] rounded px-1.5 text-center text-xs font-semibold leading-5",
                    active ? "bg-primary/10 text-brand-700" : "bg-sunken text-muted",
                  )}
                >
                  {counts[key]}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      <RecordList
        empty={filter === "all" ? "No centres" : "No centres match this filter"}
        columns={["Village or town", "Places", "Licence", "Expires", "Fee"]}
        rows={visible.map((f) => {
          const lic = f.licence;
          const appId = lic?.applicationId ?? appByFacility.get(f.id);
          const revoked = lic?.status === "REVOKED";
          return {
            id: f.id,
            href: appId ? `/regulator/applications/${appId}` : undefined,
            title: f.name,
            subtitle: `${licenceTypeLabel(f.licenseType)} · Region ${findRegion(f.regionId)?.number ?? "—"}`,
            cells: [
              f.city,
              String(f.capacity),
              lic ? (
                <span key="l" className="flex flex-col gap-1">
                  <span className="tabular whitespace-nowrap">{lic.licenseNumber}</span>
                  <LicenceBadge licence={lic} enforcement={f.adverseActions} />
                </span>
              ) : (
                "—"
              ),
              // A revoked licence has no expiry to watch and no fee falling due.
              <span key="e" className="whitespace-nowrap">{lic && !revoked ? fmtDate(lic.expiresAt) : "—"}</span>,
              !lic ? (
                "—"
              ) : revoked && !lic.feePaidAt ? (
                <span key="f" className="text-muted">Not due</span>
              ) : (
                <span key="f" className="inline-flex flex-wrap items-center gap-2">
                  {fmtMoney(lic.feeAmount)}
                  <Badge tone={lic.feePaidAt ? "success" : "warn"} size="sm">
                    {lic.feePaidAt ? "Paid" : "Unpaid"}
                  </Badge>
                </span>
              ),
            ],
          };
        })}
      />
    </div>
  );
}
