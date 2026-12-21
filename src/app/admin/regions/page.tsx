import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { InfoTip } from "@/components/ui/InfoTip";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { OPEN_APPLICATION_WHERE } from "@/lib/centre-counts";
import { STAFF_ROLE_LABEL } from "@/lib/staff-users";
import { CoverageGrid, type CoverageStaff } from "./CoverageGrid";

export const dynamic = "force-dynamic";

export default async function RegionsPage() {
  const [regions, staffRows, licensed, open] = await Promise.all([
    prisma.region.findMany({ orderBy: { number: "asc" }, select: { id: true, number: true, name: true } }),
    prisma.user.findMany({
      where: { status: "ACTIVE", role: { in: ["REGULATOR", "INSPECTOR"] } },
      orderBy: [{ role: "desc" }, { name: "asc" }],
      select: { id: true, name: true, role: true, coverageRegions: { select: { id: true } } },
    }),
    // Same definitions as the overview tiles (src/lib/centre-counts.ts), split by region.
    prisma.facility.groupBy({ by: ["regionId"], where: { licenses: { some: { status: "ACTIVE" } } }, _count: { _all: true } }),
    prisma.application.groupBy({ by: ["regionId"], where: OPEN_APPLICATION_WHERE, _count: { _all: true } }),
  ]);

  const licensedBy = new Map(licensed.map((g) => [g.regionId, g._count._all]));
  const openBy = new Map(open.map((g) => [g.regionId, g._count._all]));
  const count = (regionId: string, role: string) =>
    staffRows.filter((s) => s.role === role && s.coverageRegions.some((r) => r.id === regionId)).length;

  const rows = regions.map((r) => {
    const officers = count(r.id, "REGULATOR");
    const inspectors = count(r.id, "INSPECTOR");
    return { ...r, officers, inspectors, gap: officers === 0 || inspectors === 0 };
  });
  const gaps = rows.filter((r) => r.gap).length;

  const staff: CoverageStaff[] = staffRows.map((s) => ({
    id: s.id,
    name: s.name,
    roleLabel: STAFF_ROLE_LABEL[s.role as keyof typeof STAFF_ROLE_LABEL] ?? s.role,
    regionIds: s.coverageRegions.map((r) => r.id),
  }));

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Regions and coverage</h1>

      <section className="card overflow-hidden" aria-labelledby="regions-h">
        <div className="flex min-h-[3.75rem] items-center justify-between border-b border-line px-5 py-3 sm:px-6">
          <h2 id="regions-h" className="text-lg font-semibold text-foreground">
            Regions
          </h2>
          {gaps > 0 ? (
            <Badge tone="warn" dot>
              {gaps === 1 ? "1 region not covered" : `${gaps} regions not covered`}
            </Badge>
          ) : (
            <Badge tone="success" dot>
              All regions covered
            </Badge>
          )}
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Region</TableHead>
              <TableHead className="text-right">Licensing officers</TableHead>
              <TableHead className="text-right">Inspectors</TableHead>
              <TableHead className="text-right">Licensed centres</TableHead>
              <TableHead className="text-right">Open applications</TableHead>
              <TableHead>Coverage</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-medium text-foreground">
                  Region {r.number} · {r.name}
                </TableCell>
                <TableCell className="tabular text-right">{r.officers}</TableCell>
                <TableCell className="tabular text-right">{r.inspectors}</TableCell>
                <TableCell className="tabular text-right">{licensedBy.get(r.id) ?? 0}</TableCell>
                <TableCell className="tabular text-right">{openBy.get(r.id) ?? 0}</TableCell>
                <TableCell>
                  {r.gap ? (
                    <Badge tone="warn" dot>
                      Gap
                    </Badge>
                  ) : (
                    <Badge tone="success" dot>
                      Covered
                    </Badge>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>

      <section className="space-y-3" aria-labelledby="coverage-h">
        <div className="flex items-center gap-2">
          <h2 id="coverage-h" className="text-lg font-semibold text-foreground">
            Who covers each region
          </h2>
          <InfoTip label="About: Who covers each region">
            A licensing officer or inspector sees and works on the records of the regions ticked here. Each saved change is
            recorded in the audit log. Every officer and inspector needs at least one region.
          </InfoTip>
        </div>
        {staff.length === 0 ? (
          <p className="card px-5 py-6 text-base text-muted sm:px-6">No active licensing officers or inspectors.</p>
        ) : (
          <CoverageGrid staff={staff} regions={regions} />
        )}
      </section>
    </div>
  );
}
