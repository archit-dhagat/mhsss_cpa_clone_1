import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { ChevronRight, Inbox, Search } from "lucide-react";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/db";
import { fmtDate, fmtMoney } from "@/lib/format";
import { REGIONS, findRegion, regionLabel } from "@/lib/guyana";
import {
  effectiveStatus,
  SUBSIDY_STATUS_LABEL,
  SUBSIDY_STATUSES,
  type SubsidyStatus,
} from "@/lib/subsidy";
import { subsidyScope } from "@/lib/subsidy-server";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatTile } from "@/components/ui/stat-tile";
import { EmptyState } from "@/components/ui/empty-state";
import { SubsidyStatusBadge } from "@/components/subsidy/SubsidyStatusBadge";

function statusWhere(s: SubsidyStatus, now: Date): Prisma.CapsApplicationWhereInput {
  switch (s) {
    case "APPROVED":
      return { status: "APPROVED", OR: [{ periodEnd: null }, { periodEnd: { gte: now } }] };
    case "ENDED":
      return { OR: [{ status: "ENDED" }, { status: "APPROVED", periodEnd: { lt: now } }] };
    case "DECLINED":
      return { status: { in: ["DECLINED", "DENIED"] } };
    case "UNDER_REVIEW":
      return { status: { in: ["UNDER_REVIEW", "DOCS_REQUESTED"] } };
    default:
      return { status: s };
  }
}

export default async function OfficerSubsidyQueue({
  searchParams,
}: {
  searchParams: { q?: string; status?: string; region?: string };
}) {
  const session = (await getSession())!;
  const now = new Date();
  const scope = subsidyScope(session);

  const allowedRegions = session.role === "ADMIN" ? REGIONS.map((r) => r.id) : session.regionIds;
  const region = searchParams.region && allowedRegions.includes(searchParams.region) ? searchParams.region : "";
  const status = (SUBSIDY_STATUSES as string[]).includes(searchParams.status ?? "")
    ? (searchParams.status as SubsidyStatus)
    : "";
  const q = (searchParams.q ?? "").trim().slice(0, 80);

  const filters: Prisma.CapsApplicationWhereInput[] = [scope];
  if (region) filters.push({ chosenFacility: { regionId: region } });
  if (status) filters.push(statusWhere(status, now));
  if (q) {
    filters.push({
      OR: [
        { caseNumber: { contains: q, mode: "insensitive" } },
        { applicant: { name: { contains: q, mode: "insensitive" } } },
        { chosenFacility: { name: { contains: q, mode: "insensitive" } } },
      ],
    });
  }

  const [cases, counts] = await Promise.all([
    prisma.capsApplication.findMany({
      where: { AND: filters },
      orderBy: [{ submittedAt: "asc" }],
      take: 200,
      include: {
        applicant: { select: { name: true } },
        chosenFacility: { select: { name: true, regionId: true } },
        _count: { select: { children: true } },
      },
    }),
    Promise.all(
      (["SUBMITTED", "UNDER_REVIEW", "APPROVED", "DECLINED"] as SubsidyStatus[]).map((s) =>
        prisma.capsApplication.count({ where: { AND: [scope, statusWhere(s, now)] } })
      )
    ),
  ]);

  // Waiting cases first (oldest first), then decided cases (newest first).
  const rows = cases
    .map((c) => ({ ...c, eff: effectiveStatus(c, now) }))
    .sort((a, b) => {
      const wa = a.eff === "SUBMITTED" || a.eff === "UNDER_REVIEW" ? 0 : 1;
      const wb = b.eff === "SUBMITTED" || b.eff === "UNDER_REVIEW" ? 0 : 1;
      if (wa !== wb) return wa - wb;
      const ta = a.submittedAt?.getTime() ?? 0;
      const tb = b.submittedAt?.getTime() ?? 0;
      return wa === 0 ? ta - tb : tb - ta;
    });

  const tile = (s: SubsidyStatus) => `/regulator/subsidy?status=${s}`;

  return (
    <div className="space-y-6">
      <h1 className="text-display-sm">Childcare subsidy</h1>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="New" value={counts[0]} tone="info" href={tile("SUBMITTED")} />
        <StatTile label="Under review" value={counts[1]} tone="warn" href={tile("UNDER_REVIEW")} />
        <StatTile label="Approved" value={counts[2]} tone="success" href={tile("APPROVED")} />
        <StatTile label="Declined" value={counts[3]} tone="danger" href={tile("DECLINED")} />
      </div>

      <form method="get" className="card grid grid-cols-1 gap-3 p-4 sm:p-5 md:grid-cols-2 md:items-end xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
        <div className="md:col-span-2 xl:col-span-1">
          <label htmlFor="q" className="label">
            Search
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden="true" />
            <Input id="q" name="q" type="search" defaultValue={q} placeholder="Case, parent or centre" className="pl-11" />
          </div>
        </div>
        <div>
          <label htmlFor="status" className="label">
            Status
          </label>
          <select id="status" name="status" defaultValue={status} className="input">
            <option value="">All</option>
            {SUBSIDY_STATUSES.map((s) => (
              <option key={s} value={s}>
                {SUBSIDY_STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="region" className="label">
            Region
          </label>
          <select id="region" name="region" defaultValue={region} className="input">
            <option value="">{allowedRegions.length === 1 ? `Region ${findRegion(allowedRegions[0])?.number ?? ""}` : "All my regions"}</option>
            {allowedRegions.length > 1 &&
              allowedRegions.map((r) => (
                <option key={r} value={r} title={regionLabel(r)}>
                  Region {findRegion(r)?.number}
                </option>
              ))}
          </select>
        </div>
        <Button type="submit" className="w-full md:col-span-2 xl:col-span-1 xl:w-auto">
          <Search aria-hidden="true" /> Filter
        </Button>
      </form>

      {rows.length === 0 ? (
        <EmptyState icon={<Inbox />} title="No cases" />
      ) : (
        <>
          {/* Phones and tablets: cards */}
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:hidden">
            {rows.map((c) => (
              <li key={c.id}>
                <Link href={`/regulator/subsidy/${c.id}`} className="card block h-full p-4 hover:border-line-strong">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-lg font-semibold text-foreground">{c.applicant.name}</p>
                      <p className="tabular text-[0.9375rem] text-muted">{c.caseNumber}</p>
                    </div>
                    <ChevronRight className="mt-1 h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
                  </div>
                  <div className="mt-2">
                    <SubsidyStatusBadge status={c.eff} />
                  </div>
                  <p className="mt-2 text-[0.9375rem] text-ink-700">
                    {c.chosenFacility?.name ?? "—"} · {c._count.children} {c._count.children === 1 ? "child" : "children"}
                  </p>
                </Link>
              </li>
            ))}
          </ul>

          {/* Wide screens: table */}
          <div className="card relative hidden xl:block">
            <table className="table">
              <thead>
                <tr>
                  <th>Parent</th>
                  <th>Status</th>
                  <th>Centre</th>
                  <th>Children</th>
                  <th>Award</th>
                  <th>Submitted</th>
                  <th>
                    <span className="sr-only">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link href={`/regulator/subsidy/${c.id}`} className="font-medium text-foreground hover:underline">
                        {c.applicant.name}
                      </Link>
                      <div className="tabular whitespace-nowrap text-sm text-muted">{c.caseNumber}</div>
                    </td>
                    <td>
                      <SubsidyStatusBadge status={c.eff} />
                    </td>
                    <td>
                      <div>{c.chosenFacility?.name ?? "—"}</div>
                      <div className="text-sm text-muted">
                        {c.chosenFacility ? `Region ${c.chosenFacility.regionId.slice(1)}` : ""}
                      </div>
                    </td>
                    <td className="tabular">{c._count.children}</td>
                    <td className="tabular">{c.awardTotalGyd != null ? fmtMoney(c.awardTotalGyd) : "—"}</td>
                    <td className="whitespace-nowrap">{fmtDate(c.submittedAt)}</td>
                    <td className="text-right">
                      <Link
                        href={`/regulator/subsidy/${c.id}`}
                        className="inline-flex min-h-[3rem] items-center gap-1 font-medium text-brand-700 hover:underline"
                      >
                        Open <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
