import { GraduationCap } from "lucide-react";
import { prisma } from "@/lib/db";
import { staffScope } from "@/lib/scope";
import type { SessionPayload } from "@/lib/session";
import { centreSummary } from "@/lib/training/summary";
import { InfoTip } from "@/components/ui/InfoTip";

/**
 * Read-only staff training summary for the centre under assessment. The page
 * has already checked region scope; the staff query is scoped again here.
 */
export async function StaffTrainingCard({ facilityId, session }: { facilityId: string | null; session: SessionPayload }) {
  const [staff, courses] = facilityId
    ? await Promise.all([
        prisma.centreStaff.findMany({
          where: { AND: [staffScope(session), { facilityId }] },
          select: {
            id: true,
            facilityId: true,
            position: true,
            status: true,
            trainingState: true,
            records: { select: { courseId: true, overallProgress: true, isCompleted: true, source: true, verifiedById: true } },
          },
        }),
        prisma.trainingCourse.findMany({ select: { id: true, contentType: true, recommended: true, positions: true } }),
      ])
    : [[], []];

  const sum = facilityId && staff.length ? centreSummary(facilityId, staff, courses) : null;

  return (
    <section className="card" aria-labelledby="staff-training-heading">
      <div className="card-body">
        <h2 id="staff-training-heading" className="flex items-center gap-2 text-xl font-semibold">
          <GraduationCap className="h-5 w-5 text-ink-400" aria-hidden="true" />
          Staff training
          <InfoTip label="About: Staff training">
            From the centre&apos;s staff roster and Coursera progress. Shown for information only. The course list is a sample, to be
            confirmed by the CPA.
          </InfoTip>
        </h2>
        {sum ? (
          <dl className="mt-4 grid gap-x-6 gap-y-4 sm:grid-cols-3">
            <Fact label="Active staff" value={String(sum.activeStaff)} />
            <Fact label="Courses complete" value={sum.percent === null ? "—" : `${sum.percent}%`} />
            <Fact label="Certificates to verify" value={String(sum.unverifiedManual)} warn={sum.unverifiedManual > 0} />
          </dl>
        ) : (
          <p className="mt-3 text-base text-muted">No staff roster</p>
        )}
      </div>
    </section>
  );
}

function Fact({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={warn ? "tabular mt-0.5 text-2xl font-semibold text-warning-700" : "tabular mt-0.5 text-2xl font-semibold text-foreground"}>
        {value}
      </dd>
    </div>
  );
}
