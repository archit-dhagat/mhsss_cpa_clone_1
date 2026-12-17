import { pageSession } from "@/app/regulator/_lib/session";
import { CalendarClock, CalendarDays, AlertTriangle, CheckCircle2 } from "lucide-react";
import { prisma } from "@/lib/db";
import { inspectionScope } from "@/lib/scope";
import { StatTile } from "@/components/ui/stat-tile";
import { AssessmentCards } from "./_lib/AssessmentCards";

export const dynamic = "force-dynamic";

const appSelect = { select: { caseNumber: true, centerName: true, licenseType: true, city: true, regionId: true } } as const;

export default async function MyAssessments() {
  const session = await pageSession();
  const mine = session.role === "ADMIN" ? {} : { inspectorId: session.userId, ...inspectionScope(session) };
  const now = new Date();
  const dayEnd = new Date(now);
  dayEnd.setHours(23, 59, 59, 999);
  const weekEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const dayStart = new Date(now);
  dayStart.setHours(0, 0, 0, 0);

  const [open, doneCount] = await Promise.all([
    prisma.inspection.findMany({
      where: { ...mine, completedAt: null },
      orderBy: { scheduledFor: "asc" },
      include: { application: appSelect },
    }),
    prisma.inspection.count({ where: { ...mine, completedAt: { not: null } } }),
  ]);

  const today = open.filter((i) => i.scheduledFor >= dayStart && i.scheduledFor <= dayEnd).length;
  const week = open.filter((i) => i.scheduledFor >= dayStart && i.scheduledFor <= weekEnd).length;
  const overdue = open.filter((i) => i.scheduledFor < dayStart).length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold">My assessments</h1>
      </div>

      <section aria-label="Summary" className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Today" value={today} tone="brand" icon={<CalendarClock />} />
        <StatTile label="Next 7 days" value={week} tone="info" icon={<CalendarDays />} href="/inspector/schedule" />
        <StatTile label="Overdue" value={overdue} tone={overdue ? "danger" : "neutral"} icon={<AlertTriangle />} />
        <StatTile label="Completed" value={doneCount} tone="success" icon={<CheckCircle2 />} href="/inspector/history" />
      </section>

      <section aria-labelledby="open-heading" className="space-y-4">
        <h2 id="open-heading" className="text-2xl font-semibold">
          To do
        </h2>
        <AssessmentCards items={open} empty="No assessments assigned" />
      </section>
    </div>
  );
}
