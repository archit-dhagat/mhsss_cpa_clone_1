import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { RecordList } from "@/components/staff/RecordList";
import { fmtDate } from "@/lib/format";
import { SubPageHeader, plain } from "../_lib/SubPage";

export const dynamic = "force-dynamic";

const STATUS: Record<string, { label: string; tone: "neutral" | "warn" | "info" | "success" | "danger" }> = {
  DRAFT: { label: "Draft", tone: "neutral" },
  REVIEW: { label: "Awaiting approval", tone: "warn" },
  APPROVED: { label: "Approved", tone: "info" },
  DEPLOYED: { label: "Live", tone: "success" },
  ROLLED_BACK: { label: "Rolled back", tone: "danger" },
  CLOSED: { label: "Closed", tone: "neutral" },
};

export default async function ChangeControlPage() {
  const items = await prisma.changeRequest.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="space-y-6">
      <SubPageHeader title="Change control" />
      <RecordList
        titleHeader="Change"
        empty="No changes recorded"
        columns={["Affects", "Status", "Requested by", "Approved by", "Live"]}
        rows={items.map((c) => {
          const st = STATUS[c.status];
          const scope = [c.scopeFinancial && "Fees", c.scopePci && "Payments", c.scopePii && "Personal data"]
            .filter(Boolean)
            .join(", ");
          return {
            id: c.id,
            title: c.title,
            subtitle: c.ticketNumber,
            cells: [
              scope || "—",
              <Badge key="s" tone={st?.tone ?? "neutral"} dot>{st?.label ?? plain(c.status)}</Badge>,
              c.requestedBy,
              c.approvedBy ?? "—",
              fmtDate(c.deployedAt),
            ],
          };
        })}
      />
    </div>
  );
}
