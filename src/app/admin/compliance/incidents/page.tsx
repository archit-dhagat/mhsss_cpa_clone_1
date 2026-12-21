import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { RecordList } from "@/components/staff/RecordList";
import { fmtDate } from "@/lib/format";
import { SubPageHeader, plain } from "../_lib/SubPage";
import { INCIDENT_CATEGORY } from "../_lib/audit-labels";

export const dynamic = "force-dynamic";

const SEVERITY: Record<string, { label: string; tone: "danger" | "warn" | "info" | "neutral" }> = {
  HIGH: { label: "High", tone: "danger" },
  MEDIUM: { label: "Medium", tone: "warn" },
  LOW: { label: "Low", tone: "info" },
};


const STATUS: Record<string, { label: string; tone: "warn" | "info" | "success" | "neutral" }> = {
  DETECTED: { label: "Open", tone: "warn" },
  CONTAINED: { label: "Contained", tone: "info" },
  RECOVERED: { label: "Recovered", tone: "info" },
  CLOSED: { label: "Closed", tone: "success" },
};

export default async function IncidentsPage() {
  const items = await prisma.securityIncident.findMany({ orderBy: { detectedAt: "desc" } });

  return (
    <div className="space-y-6">
      <SubPageHeader title="Incidents" />
      <RecordList
        titleHeader="Incident"
        empty="No incidents recorded"
        columns={["Severity", "Status", "Found", "Records affected"]}
        rows={items.map((i) => {
          const sev = SEVERITY[i.severity];
          const st = STATUS[i.status];
          return {
            id: i.id,
            title: INCIDENT_CATEGORY[i.category] ?? plain(i.category),
            subtitle: i.caseNumber,
            cells: [
              <Badge key="v" tone={sev?.tone ?? "neutral"}>{sev?.label ?? plain(i.severity)}</Badge>,
              <Badge key="s" tone={st?.tone ?? "neutral"} dot>{st?.label ?? plain(i.status)}</Badge>,
              fmtDate(i.detectedAt),
              String(i.affectedRecordsCount ?? 0),
            ],
          };
        })}
      />
    </div>
  );
}
