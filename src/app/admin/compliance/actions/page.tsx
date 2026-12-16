import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { InfoTip } from "@/components/ui/InfoTip";
import { RecordList } from "@/components/staff/RecordList";
import { fmtDate } from "@/lib/format";
import { SubPageHeader, plain } from "../_lib/SubPage";

export const dynamic = "force-dynamic";

const PRIORITY: Record<string, { label: string; tone: "danger" | "warn" | "info" | "neutral" }> = {
  CRITICAL: { label: "Critical", tone: "danger" },
  HIGH: { label: "High", tone: "warn" },
  MODERATE: { label: "Medium", tone: "info" },
  LOW: { label: "Low", tone: "neutral" },
};

const STATUS: Record<string, { label: string; tone: "warn" | "info" | "danger" | "neutral" | "success" }> = {
  OPEN: { label: "Open", tone: "warn" },
  IN_PROGRESS: { label: "In progress", tone: "info" },
  DELAYED: { label: "Overdue", tone: "danger" },
  RISK_ACCEPTED: { label: "Risk accepted", tone: "neutral" },
  CLOSED: { label: "Closed", tone: "success" },
};

/** Action plan: open security and data-protection weaknesses (Poam table). */
export default async function ActionPlanPage() {
  const items = await prisma.poam.findMany({ orderBy: [{ status: "asc" }, { targetCloseAt: "asc" }] });

  return (
    <div className="space-y-6">
      <SubPageHeader title="Action plan" />
      <RecordList
        titleHeader="Action"
        empty="No open actions"
        columns={["Priority", "Status", "Owner", "Due", "Details"]}
        rows={items.map((p) => {
          const pr = PRIORITY[p.severity];
          const st = STATUS[p.status];
          return {
            id: p.id,
            title: p.title,
            subtitle: p.poamNumber,
            cells: [
              <Badge key="p" tone={pr?.tone ?? "neutral"}>{pr?.label ?? plain(p.severity)}</Badge>,
              <Badge key="s" tone={st?.tone ?? "neutral"} dot>{st?.label ?? plain(p.status)}</Badge>,
              p.pointOfContact ?? "—",
              fmtDate(p.targetCloseAt),
              <InfoTip key="i" label={`About: ${p.title}`}>{p.weaknessDescription}</InfoTip>,
            ],
          };
        })}
      />
    </div>
  );
}
