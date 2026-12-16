import { pageSession } from "@/app/regulator/_lib/session";
import { AlertTriangle, Banknote, Scale, CheckCircle2 } from "lucide-react";
import { prisma } from "@/lib/db";
import { adverseActionScope } from "@/lib/scope";
import { fmtDate, fmtMoney } from "@/lib/format";
import { findRegion } from "@/lib/guyana";
import { Badge } from "@/components/ui/badge";
import { StatTile } from "@/components/ui/stat-tile";
import { RecordList } from "@/components/staff/RecordList";
import { actionLabel, caseStatusLabel } from "./labels";

export const dynamic = "force-dynamic";

export default async function CompliancePage() {
  const session = await pageSession();
  const cases = await prisma.adverseAction.findMany({
    where: adverseActionScope(session),
    orderBy: { createdAt: "desc" },
    include: { facility: { select: { name: true, regionId: true } } },
  });
  const open = cases.filter((c) => !c.resolvedAt);
  const closed = cases.filter((c) => c.resolvedAt);
  const fines = open.reduce((s, c) => s + (c.fineAmount ?? 0), 0);

  const rows = (list: typeof cases) =>
    list.map((c) => ({
      id: c.id,
      href: `/regulator/enforcement/${c.id}`,
      title: c.facility.name,
      subtitle: `${c.caseNumber} · Region ${findRegion(c.facility.regionId)?.number ?? "—"}`,
      cells: [
        actionLabel(c.actionType),
        c.fineAmount ? fmtMoney(c.fineAmount) : "—",
        <Badge key="s" tone={c.resolvedAt ? "success" : c.status === "APPEAL_PENDING" ? "info" : "warn"} dot>
          {caseStatusLabel(c.status)}
        </Badge>,
        <span key="d" className="whitespace-nowrap">{fmtDate(c.resolvedAt ?? c.createdAt)}</span>,
      ],
    }));

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-semibold">Compliance</h1>
      <section aria-label="Summary" className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Open cases" value={open.length} tone="warn" icon={<AlertTriangle />} />
        <StatTile label="Fines due" value={fmtMoney(fines)} tone="danger" icon={<Banknote />} />
        <StatTile label="Under appeal" value={open.filter((c) => c.status === "APPEAL_PENDING").length} tone="info" icon={<Scale />} />
        <StatTile label="Resolved" value={closed.length} tone="success" icon={<CheckCircle2 />} />
      </section>
      <section aria-labelledby="open-h" className="space-y-3">
        <h2 id="open-h" className="text-xl font-semibold">Open</h2>
        <RecordList empty="No open cases" columns={["Action", "Fine", "Status", "Issued"]} rows={rows(open)} />
      </section>
      {closed.length > 0 && (
        <section aria-labelledby="closed-h" className="space-y-3">
          <h2 id="closed-h" className="text-xl font-semibold">Resolved</h2>
          <RecordList empty="" columns={["Action", "Fine", "Status", "Resolved"]} rows={rows(closed)} />
        </section>
      )}
    </div>
  );
}
