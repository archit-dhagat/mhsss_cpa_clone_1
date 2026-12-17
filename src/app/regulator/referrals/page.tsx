import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, ChevronRight, FolderOpen, Plus, Send, Archive } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { CASE_STAFF_ROLES, staffRegionWhere } from "@/lib/adoption";
import { maskName } from "@/lib/adoption-statuses";
import {
  CARE_TYPE_LABEL,
  REFERRAL_REASON_LABEL,
  REFERRAL_STATUS_LABEL,
  REFERRAL_STATUS_TONE,
  isReferralStatus,
  type ReferralStatus,
} from "@/lib/referrals";
import { regionLabel } from "@/lib/guyana";
import { fmtDate } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { StatTile } from "@/components/ui/stat-tile";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterChip } from "../adoption/_ui";

export const dynamic = "force-dynamic";

export default async function ReferralsList({ searchParams }: { searchParams: { status?: string } }) {
  const session = await getSession();
  if (!session || !CASE_STAFF_ROLES.includes(session.role)) notFound();
  const status: ReferralStatus | undefined = isReferralStatus(searchParams.status) ? searchParams.status : undefined;
  const scope = staffRegionWhere(session);

  const [rows, grouped] = await Promise.all([
    prisma.childReferral.findMany({
      where: { ...scope, ...(status ? { status } : {}) },
      orderBy: [{ status: "desc" }, { createdAt: "desc" }],
    }),
    prisma.childReferral.groupBy({ by: ["status"], where: scope, _count: { _all: true } }),
  ]);
  const facilityIds = rows.map((r) => r.facilityId).filter((x): x is string => !!x);
  const centres = await prisma.facility.findMany({ where: { id: { in: facilityIds } }, select: { id: true, name: true } });
  const count = (s: ReferralStatus) => grouped.find((g) => g.status === s)?._count._all ?? 0;
  const total = grouped.reduce((n, g) => n + g._count._all, 0);
  const scopeLine = session.role === "ADMIN" ? "All regions" : session.regionIds.map((r) => regionLabel(r)).join(", ");

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-display-sm">Day and night care referrals</h1>
          <p className="mt-1 text-base text-muted">{scopeLine}</p>
        </div>
        <Link href="/regulator/referrals/new" className="btn-primary w-full sm:w-auto">
          <Plus className="h-5 w-5" aria-hidden="true" />
          New referral
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatTile label="Open" value={count("OPEN")} tone="info" icon={<FolderOpen />} href="/regulator/referrals?status=OPEN" />
        <StatTile label="Placed" value={count("PLACED")} tone="success" icon={<CheckCircle2 />} href="/regulator/referrals?status=PLACED" />
        <StatTile label="Closed" value={count("CLOSED")} tone="neutral" icon={<Archive />} href="/regulator/referrals?status=CLOSED" />
      </div>

      <nav aria-label="Status" className="flex flex-wrap gap-2">
        <FilterChip label="All" href="/regulator/referrals" active={!status} count={total} />
        {(["OPEN", "PLACED", "CLOSED"] as const).map((s) => (
          <FilterChip key={s} label={REFERRAL_STATUS_LABEL[s]} href={`/regulator/referrals?status=${s}`} active={status === s} count={count(s)} />
        ))}
      </nav>

      {rows.length === 0 ? (
        <EmptyState icon={<Send />} title="No referrals" />
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:hidden">
            {rows.map((r) => (
              <li key={r.id}>
                <Link href={`/regulator/referrals/${r.id}`} className="card block p-4 transition-colors hover:border-primary">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-sm text-muted">{r.reference}</p>
                      <p className="mt-0.5 text-lg font-semibold text-foreground">{maskName(r.childFirstName, r.childSurname)}</p>
                      <p className="text-base text-muted">{CARE_TYPE_LABEL[r.careType]} · Region {r.regionId.slice(1)}</p>
                    </div>
                    <ChevronRight className="mt-1 h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
                  </div>
                  <div className="mt-2">
                    <Badge tone={REFERRAL_STATUS_TONE[r.status as ReferralStatus]} dot>{REFERRAL_STATUS_LABEL[r.status as ReferralStatus]}</Badge>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <div className="card relative hidden xl:block">
            <table className="table">
              <caption className="sr-only">Referrals</caption>
              <thead>
                <tr>
                  <th scope="col">Case number</th>
                  <th scope="col">Child</th>
                  <th scope="col">Reason</th>
                  <th scope="col">Centre</th>
                  <th scope="col">Status</th>
                  <th scope="col">Opened</th>
                  <th scope="col"><span className="sr-only">Open</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="whitespace-nowrap font-mono text-sm">{r.reference}</td>
                    <td className="whitespace-nowrap">
                      <span className="block font-medium text-foreground">{maskName(r.childFirstName, r.childSurname)}</span>
                      <span className="block text-sm text-muted">{CARE_TYPE_LABEL[r.careType]}</span>
                    </td>
                    <td>{REFERRAL_REASON_LABEL[r.reasonCategory]}</td>
                    <td>{centres.find((c) => c.id === r.facilityId)?.name ?? "—"}</td>
                    <td><Badge tone={REFERRAL_STATUS_TONE[r.status as ReferralStatus]} dot>{REFERRAL_STATUS_LABEL[r.status as ReferralStatus]}</Badge></td>
                    <td className="whitespace-nowrap">{fmtDate(r.createdAt)}</td>
                    <td className="text-right">
                      <Link href={`/regulator/referrals/${r.id}`} className="btn-outline min-h-[3rem] whitespace-nowrap">
                        Open <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        <span className="sr-only">{r.reference}</span>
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
