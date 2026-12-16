import { ShieldCheck, ShieldAlert, Hourglass } from "lucide-react";
import { prisma } from "@/lib/db";
import { fmtDate } from "@/lib/format";
import { humanStatus } from "@/lib/statuses";
import { Badge } from "@/components/ui/badge";
import { StatTile } from "@/components/ui/stat-tile";
import { RecordList } from "@/components/staff/RecordList";
import { CLEARANCE_LABEL, CLEARANCE_TONE, PERSON_TYPE, clearanceStage } from "./clearance";

export const dynamic = "force-dynamic";

export default async function PoliceClearancesPage() {
  const checks = await prisma.backgroundCheck.findMany({
    orderBy: { appliedAt: "desc" },
    include: { subject: { select: { name: true } } },
  });
  const stages = checks.map((c) => clearanceStage(c.status));
  const n = (s: string) => stages.filter((x) => x === s).length;

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-semibold">Police clearances</h1>
      <section aria-label="Summary" className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-3">
        <StatTile label="Waiting" value={n("REQUESTED") + n("WITH_POLICE")} tone="info" icon={<Hourglass />} />
        <StatTile label="Cleared" value={n("CLEARED")} tone="success" icon={<ShieldCheck />} />
        <StatTile label="Not cleared" value={n("NOT_CLEARED") + n("APPEAL")} tone="danger" icon={<ShieldAlert />} />
      </section>
      <RecordList
        titleHeader="Person"
        empty="No police clearances"
        columns={["Role", "Status", "Requested", "Valid until"]}
        rows={checks.map((c, i) => {
          const st = stages[i];
          return {
            id: c.id,
            href: `/regulator/background-checks/${c.id}`,
            title: c.subject.name,
            cells: [
              PERSON_TYPE[c.applicantType] ?? humanStatus(c.applicantType),
              <Badge key="s" tone={CLEARANCE_TONE[st]} dot>{CLEARANCE_LABEL[st]}</Badge>,
              <span key="a" className="whitespace-nowrap">{fmtDate(c.appliedAt)}</span>,
              <span key="e" className="whitespace-nowrap">{fmtDate(c.expiresAt)}</span>,
            ],
          };
        })}
      />
    </div>
  );
}
