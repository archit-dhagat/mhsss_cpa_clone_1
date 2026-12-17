import { pageSession } from "@/app/regulator/_lib/session";
import { prisma } from "@/lib/db";
import { inspectionScope } from "@/lib/scope";
import { fmtDate } from "@/lib/format";
import { EmptyState } from "@/components/ui/empty-state";
import { AssessmentCards } from "../_lib/AssessmentCards";

export const dynamic = "force-dynamic";

export default async function SchedulePage() {
  const session = await pageSession();
  const mine = session.role === "ADMIN" ? {} : { inspectorId: session.userId, ...inspectionScope(session) };
  const upcoming = await prisma.inspection.findMany({
    where: { ...mine, completedAt: null },
    orderBy: { scheduledFor: "asc" },
    include: { application: { select: { caseNumber: true, centerName: true, licenseType: true, city: true, regionId: true } } },
  });

  const byDay = new Map<string, typeof upcoming>();
  for (const i of upcoming) {
    const key = fmtDate(i.scheduledFor);
    if (!byDay.has(key)) byDay.set(key, []);
    byDay.get(key)!.push(i);
  }

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-semibold">Schedule</h1>
      {byDay.size === 0 ? (
        <EmptyState title="Nothing scheduled" />
      ) : (
        Array.from(byDay.entries()).map(([day, items]) => (
          <section key={day} aria-label={day} className="space-y-3">
            <h2 className="text-lg font-semibold text-foreground">{day}</h2>
            <AssessmentCards items={items} empty="" />
          </section>
        ))
      )}
    </div>
  );
}
