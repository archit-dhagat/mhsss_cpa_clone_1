import { pageSession } from "@/app/regulator/_lib/session";
import { Building2, ScrollText, Inbox, ShieldAlert, AlertTriangle, HandCoins } from "lucide-react";
import { prisma } from "@/lib/db";
import { adverseActionScope, applicationScope, facilityScope, licenceScope } from "@/lib/scope";
import { REGIONS } from "@/lib/guyana";
import { fmtMoney } from "@/lib/format";
import { subsidyScope } from "@/lib/subsidy-server";
import { StatTile } from "@/components/ui/stat-tile";
import { RecordList } from "@/components/staff/RecordList";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const session = await pageSession();
  const [centres, licences, inPipeline, notCleared, openCases, subsidyAwarded, byRegion] = await Promise.all([
    prisma.facility.count({ where: { ...facilityScope(session), status: "ACTIVE" } }),
    prisma.license.count({ where: { ...licenceScope(session), status: "ACTIVE" } }),
    prisma.application.count({
      where: { ...applicationScope(session), status: { notIn: ["DRAFT", "LICENSED", "PROVISIONAL", "REFUSED", "REVOKED", "WITHDRAWN"] } },
    }),
    prisma.backgroundCheck.count({ where: { outcome: "UNSATISFACTORY" } }),
    prisma.adverseAction.count({ where: { ...adverseActionScope(session), resolvedAt: null } }),
    // Approved (or since ended) subsidy awards in the officer's regions.
    prisma.capsApplication.aggregate({
      where: { AND: [subsidyScope(session), { status: { in: ["APPROVED", "ENDED"] } }] },
      _sum: { awardTotalGyd: true },
    }),
    prisma.application.groupBy({
      by: ["regionId", "status"],
      where: { ...applicationScope(session), status: { not: "DRAFT" } },
      _count: { _all: true },
    }),
  ]);

  const regionRows = REGIONS.map((r) => {
    const rows = byRegion.filter((x) => x.regionId === r.id);
    const sum = (pred: (s: string) => boolean) => rows.filter((x) => pred(x.status)).reduce((a, x) => a + x._count._all, 0);
    return {
      r,
      total: sum(() => true),
      open: sum((s) => !["LICENSED", "PROVISIONAL", "REFUSED", "REVOKED", "WITHDRAWN"].includes(s)),
      licensed: sum((s) => s === "LICENSED" || s === "PROVISIONAL"),
      refused: sum((s) => s === "REFUSED" || s === "REVOKED"),
    };
  }).filter((x) => x.total > 0);

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-semibold">Reports</h1>
      <section aria-label="Summary" className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3">
        <StatTile label="Licensed centres" value={centres} tone="success" icon={<Building2 />} href="/regulator/facilities" />
        <StatTile label="Active licences" value={licences} tone="success" icon={<ScrollText />} href="/regulator/licenses" />
        <StatTile label="Applications open" value={inPipeline} tone="info" icon={<Inbox />} href="/regulator/applications" />
        <StatTile label="Open compliance cases" value={openCases} tone="warn" icon={<AlertTriangle />} href="/regulator/enforcement" />
        <StatTile label="Not cleared by police" value={notCleared} tone="danger" icon={<ShieldAlert />} href="/regulator/background-checks" />
        <StatTile label="Subsidy awarded" value={fmtMoney(subsidyAwarded._sum.awardTotalGyd ?? 0)} tone="brand" icon={<HandCoins />} href="/regulator/subsidy" />
      </section>
      <section aria-labelledby="by-region" className="space-y-3">
        <h2 id="by-region" className="text-xl font-semibold">Applications by region</h2>
        <RecordList
          titleHeader="Region"
          empty="No applications"
          columns={["Open", "Licensed", "Refused or revoked", "Total"]}
          rows={regionRows.map((x) => ({
            id: x.r.id,
            title: `Region ${x.r.number}`,
            subtitle: x.r.name,
            cells: [String(x.open), String(x.licensed), String(x.refused), String(x.total)],
          }))}
        />
      </section>
    </div>
  );
}
