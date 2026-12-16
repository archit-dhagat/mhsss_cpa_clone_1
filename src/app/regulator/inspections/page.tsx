import { pageSession } from "@/app/regulator/_lib/session";
import { prisma } from "@/lib/db";
import { inspectionScope } from "@/lib/scope";
import { findRegion, licenceTypeLabel } from "@/lib/guyana";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { RecordList } from "@/components/staff/RecordList";
import { outcomeLabel, OUTCOME_TONE, type AssessmentOutcome } from "@/lib/standards";

export const dynamic = "force-dynamic";

export default async function AssessmentsPage() {
  const session = await pageSession();
  const all = await prisma.inspection.findMany({
    where: inspectionScope(session),
    orderBy: [{ scheduledFor: "asc" }],
    include: {
      application: { select: { id: true, centerName: true, licenseType: true, regionId: true } },
      inspector: { select: { name: true } },
    },
  });
  const upcoming = all.filter((i) => !i.completedAt);
  const done = all.filter((i) => i.completedAt).sort((a, b) => +b.completedAt! - +a.completedAt!);
  const sub = (a: { licenseType: string; regionId: string }) =>
    `${licenceTypeLabel(a.licenseType)} · Region ${findRegion(a.regionId)?.number ?? "—"}`;
  const now = Date.now();

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-semibold">Assessments</h1>
      <section aria-labelledby="up" className="space-y-3">
        <h2 id="up" className="text-xl font-semibold">Scheduled</h2>
        <RecordList
          empty="Nothing scheduled"
          columns={["Date", "Inspector", "Status"]}
          rows={upcoming.map((i) => ({
            id: i.id,
            href: `/regulator/applications/${i.application.id}`,
            title: i.application.centerName,
            subtitle: sub(i.application),
            cells: [
              <span key="d" className="whitespace-nowrap">{fmtDateTime(i.scheduledFor)}</span>,
              i.inspector?.name ?? "—",
              i.scheduledFor.getTime() < now ? (
                <Badge key="s" tone="danger" dot>Overdue</Badge>
              ) : (
                <Badge key="s" tone="info" dot>Scheduled</Badge>
              ),
            ],
          }))}
        />
      </section>
      <section aria-labelledby="done" className="space-y-3">
        <h2 id="done" className="text-xl font-semibold">Completed</h2>
        <RecordList
          empty="None completed"
          columns={["Date", "Inspector", "Outcome"]}
          rows={done.map((i) => ({
            id: i.id,
            href: `/regulator/applications/${i.application.id}`,
            title: i.application.centerName,
            subtitle: sub(i.application),
            cells: [
              <span key="d" className="whitespace-nowrap">{fmtDate(i.completedAt)}</span>,
              i.inspector?.name ?? "—",
              <Badge key="o" tone={OUTCOME_TONE[i.outcome as AssessmentOutcome] ?? "neutral"} dot>
                {outcomeLabel(i.outcome)}
              </Badge>,
            ],
          }))}
        />
      </section>
    </div>
  );
}
