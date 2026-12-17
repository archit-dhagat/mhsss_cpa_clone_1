import { pageSession } from "@/app/regulator/_lib/session";
import { CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import { prisma } from "@/lib/db";
import { inspectionScope } from "@/lib/scope";
import { StatTile } from "@/components/ui/stat-tile";
import { AssessmentCards } from "../_lib/AssessmentCards";

export const dynamic = "force-dynamic";

export default async function CompletedPage() {
  const session = await pageSession();
  const mine = session.role === "ADMIN" ? {} : { inspectorId: session.userId, ...inspectionScope(session) };
  const completed = await prisma.inspection.findMany({
    where: { ...mine, completedAt: { not: null } },
    orderBy: { completedAt: "desc" },
    take: 200,
    include: { application: { select: { caseNumber: true, centerName: true, licenseType: true, city: true, regionId: true } } },
  });

  const count = (o: string) => completed.filter((i) => i.outcome === o).length;

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-semibold">Completed assessments</h1>
      <section aria-label="Summary" className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-3">
        <StatTile label="Passed" value={count("PASSED")} tone="success" icon={<CheckCircle2 />} />
        <StatTile label="Compliance notice" value={count("PASSED_WITH_DEFICIENCIES")} tone="warn" icon={<AlertTriangle />} />
        <StatTile label="Failed" value={count("FAILED")} tone="danger" icon={<XCircle />} />
      </section>
      <AssessmentCards items={completed} empty="No completed assessments" />
    </div>
  );
}
