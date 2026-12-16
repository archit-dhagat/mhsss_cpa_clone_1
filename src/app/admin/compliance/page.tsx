import { ScrollText, ListChecks, AlertTriangle, Database, Briefcase, FileText, Users } from "lucide-react";
import { prisma } from "@/lib/db";
import { StatTile } from "@/components/ui/stat-tile";
import { RecordList } from "@/components/staff/RecordList";
import {
  AREA_ORDER,
  FRAMEWORK_LABEL,
  type ImplementationStatus,
} from "@/lib/compliance/controls";

export const dynamic = "force-dynamic";

export default async function ComplianceHome() {
  const [controls, auditCount, actionsOpen, incidentsOpen, dataMapRows, suppliers, changesOpen, reviews] =
    await Promise.all([
      prisma.complianceControl.findMany({ select: { framework: true, implementationStatus: true } }),
      prisma.auditLog.count(),
      prisma.poam.count({ where: { status: { in: ["OPEN", "IN_PROGRESS", "DELAYED"] } } }),
      prisma.securityIncident.count({ where: { status: { notIn: ["CLOSED"] } } }),
      prisma.dataClassification.count(),
      prisma.vendorAssessment.count(),
      prisma.changeRequest.count({ where: { status: { in: ["DRAFT", "REVIEW", "APPROVED"] } } }),
      prisma.accessReview.count(),
    ]);

  const rollup = new Map<string, Partial<Record<ImplementationStatus, number>> & { total: number }>();
  for (const c of controls) {
    const row = rollup.get(c.framework) ?? { total: 0 };
    row.total += 1;
    const s = c.implementationStatus as ImplementationStatus;
    row[s] = (row[s] ?? 0) + 1;
    rollup.set(c.framework, row);
  }

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-semibold">Security and audit</h1>

      <section aria-label="Summary" className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Audit events" value={auditCount} tone="brand" icon={<ScrollText />} href="/admin/compliance/audit" />
        <StatTile label="Open actions" value={actionsOpen} tone={actionsOpen > 0 ? "warn" : "neutral"} icon={<ListChecks />} href="/admin/compliance/actions" />
        <StatTile label="Open incidents" value={incidentsOpen} tone={incidentsOpen > 0 ? "danger" : "neutral"} icon={<AlertTriangle />} href="/admin/compliance/incidents" />
        <StatTile label="Access reviews" value={reviews} tone="info" icon={<Users />} href="/admin/compliance/access-reviews" />
        <StatTile label="Personal data fields" value={dataMapRows} tone="info" icon={<Database />} href="/admin/compliance/data-map" />
        <StatTile label="Suppliers" value={suppliers} tone="info" icon={<Briefcase />} href="/admin/compliance/vendors" />
        <StatTile label="Open changes" value={changesOpen} tone={changesOpen > 0 ? "warn" : "neutral"} icon={<FileText />} href="/admin/compliance/changes" />
      </section>

      <section aria-labelledby="areas" className="space-y-3">
        <h2 id="areas" className="text-xl font-semibold">Controls</h2>
        <RecordList
          titleHeader="Area"
          empty="No controls recorded"
          columns={["In place", "Started", "Planned"]}
          rows={AREA_ORDER.filter((a) => rollup.has(a)).map((a) => {
            const r = rollup.get(a)!;
            return {
              id: a,
              href: `/admin/compliance/${a.toLowerCase().replace(/_/g, "-")}`,
              title: FRAMEWORK_LABEL[a],
              subtitle: `${r.total} controls`,
              cells: [String(r.IMPLEMENTED ?? 0), String(r.PLACEHOLDER ?? 0), String(r.PLANNED ?? 0)],
            };
          })}
        />
      </section>
    </div>
  );
}
