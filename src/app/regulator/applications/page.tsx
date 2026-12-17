import { pageSession } from "@/app/regulator/_lib/session";
import { WorkQueue } from "@/components/staff/WorkQueue";
import { loadQueue, groupForStatus } from "../_lib/queue";

export const dynamic = "force-dynamic";

export default async function ApplicationsPage({ searchParams }: { searchParams: { status?: string } }) {
  const session = await pageSession();
  const rows = await loadQueue(session);
  const group = groupForStatus(searchParams.status);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Applications</h1>
      {/* key: a new ?status link resets the status tabs */}
      <WorkQueue
        key={group}
        rows={rows}
        initialGroup={group}
        regionIds={session.role === "ADMIN" ? null : session.regionIds}
      />
    </div>
  );
}
