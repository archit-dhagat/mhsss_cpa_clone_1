import { pageSession } from "@/app/regulator/_lib/session";
import { Inbox, Flame, CalendarClock, Hourglass, ScrollText } from "lucide-react";
import { prisma } from "@/lib/db";
import { applicationScope, inspectionScope, licenceScope } from "@/lib/scope";
import { findRegion } from "@/lib/guyana";
import { StatTile } from "@/components/ui/stat-tile";
import { WorkQueue } from "@/components/staff/WorkQueue";
import { PROVISIONAL_WARN_DAYS } from "@/lib/licence-status";
import { loadQueue } from "./_lib/queue";

export const dynamic = "force-dynamic";

export default async function OfficerDashboard() {
  const session = await pageSession();
  const scope = applicationScope(session);
  const now = new Date();
  const warnBy = new Date(now.getTime() + PROVISIONAL_WARN_DAYS * 24 * 60 * 60 * 1000);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [submitted, inChecks, assessmentsDue, provisionalExpiring, licensedThisMonth, rows] = await Promise.all([
    prisma.application.count({ where: { ...scope, status: "SUBMITTED" } }),
    prisma.application.count({ where: { ...scope, status: "EXTERNAL_CHECKS" } }),
    prisma.inspection.count({ where: { ...inspectionScope(session), completedAt: null } }),
    prisma.license.count({
      where: { ...licenceScope(session), provisional: true, status: "ACTIVE", expiresAt: { gte: now, lte: warnBy } },
    }),
    prisma.license.count({
      where: { ...licenceScope(session), provisional: false, status: "ACTIVE", issuedAt: { gte: monthStart } },
    }),
    loadQueue(session),
  ]);

  const regions =
    session.role === "ADMIN"
      ? "All regions"
      : session.regionIds
          .map((id) => findRegion(id))
          .filter(Boolean)
          .map((r) => `Region ${r!.number}`)
          .join(", ") || "No regions assigned";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold">Welcome, {session.name.split(" ")[0]}</h1>
        <p className="mt-1 text-base text-muted">{regions}</p>
      </div>

      <section aria-label="Summary" className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-5">
        <StatTile label="Submitted" value={submitted} tone="info" icon={<Inbox />} href="/regulator/applications?status=SUBMITTED" />
        <StatTile label="In checks" value={inChecks} tone="brand" icon={<Flame />} href="/regulator/applications?status=EXTERNAL_CHECKS" />
        <StatTile label="Assessments due" value={assessmentsDue} tone="info" icon={<CalendarClock />} href="/regulator/inspections" />
        <StatTile
          label="Provisional expiring"
          value={provisionalExpiring}
          tone={provisionalExpiring > 0 ? "warn" : "neutral"}
          icon={<Hourglass />}
          href="/regulator/applications?status=PROVISIONAL"
        />
        <StatTile label="Licensed this month" value={licensedThisMonth} tone="success" icon={<ScrollText />} href="/regulator/facilities?filter=licensed" />
      </section>

      <section aria-labelledby="queue-heading" className="space-y-4">
        <h2 id="queue-heading" className="text-2xl font-semibold">
          Work queue
        </h2>
        <WorkQueue rows={rows} showClosedInAll={false} regionIds={session.role === "ADMIN" ? null : session.regionIds} />
      </section>
    </div>
  );
}
