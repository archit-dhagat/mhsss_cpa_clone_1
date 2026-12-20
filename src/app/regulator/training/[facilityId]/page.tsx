import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Users, UserCheck, GraduationCap, BadgeCheck, CheckCircle2 } from "lucide-react";
import { pageSession } from "@/app/regulator/_lib/session";
import { prisma } from "@/lib/db";
import { facilityScope, staffScope } from "@/lib/scope";
import { licenceTypeLabel, regionLabel } from "@/lib/guyana";
import { appliesToPosition, centreSummary, countsAsCompleted, isUnverifiedManual, staffSummary } from "@/lib/training/summary";
import { Badge } from "@/components/ui/badge";
import { StatTile } from "@/components/ui/stat-tile";
import { EmptyState } from "@/components/ui/empty-state";
import { InfoTip } from "@/components/ui/InfoTip";
import { RECORD_SUMMARY_SELECT, TRAINING_OFFICER_ROLES, trainingCourses } from "../_lib/data";
import { POSITION_LABEL, TRAINING_STATE_LABEL, TRAINING_STATE_TONE, label } from "../_lib/labels";
import { PercentBar } from "../_lib/ui";

export const dynamic = "force-dynamic";

type Course = Awaited<ReturnType<typeof trainingCourses>>[number];
type Rec = { courseId: string; overallProgress: number | null; isCompleted: boolean; source: string; verifiedById: string | null };

function CourseCell({ course, position, record }: { course: Course; position: string; record: Rec | undefined }) {
  if (!appliesToPosition(course, position)) return <span className="text-muted" title="Not recommended for this position">n/a</span>;
  if (!record) return <span className="text-muted">—</span>;
  if (isUnverifiedManual(record)) return <Badge tone="warn" size="sm">To verify</Badge>;
  if (countsAsCompleted(record)) {
    return (
      <span className="inline-flex items-center gap-1 text-success-700">
        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
        Done
      </span>
    );
  }
  if (course.contentType !== "COURSE") return <span className="text-muted">Started</span>;
  return <PercentBar value={record.overallProgress ?? 0} />;
}

export default async function CentreTrainingPage({ params }: { params: { facilityId: string } }) {
  const session = await pageSession();
  if (!(TRAINING_OFFICER_ROLES as readonly string[]).includes(session.role)) notFound();

  const facility = await prisma.facility.findFirst({
    where: { AND: [{ id: params.facilityId }, facilityScope(session)] },
    select: { id: true, name: true, regionId: true, licenseType: true, city: true },
  });
  if (!facility) notFound();

  const [staff, allCourses] = await Promise.all([
    prisma.centreStaff.findMany({
      where: { AND: [staffScope(session), { facilityId: facility.id }] },
      orderBy: [{ status: "asc" }, { fullName: "asc" }],
      select: {
        id: true,
        facilityId: true,
        fullName: true,
        position: true,
        status: true,
        trainingState: true,
        records: { select: RECORD_SUMMARY_SELECT },
      },
    }),
    trainingCourses(),
  ]);
  const courses = allCourses.filter((c) => c.recommended);
  const summary = centreSummary(facility.id, staff, allCourses);

  return (
    <div className="space-y-6">
      <Link
        href="/regulator/training"
        className="inline-flex min-h-[3rem] items-center gap-1 text-base font-medium text-brand-700 hover:underline"
      >
        <ChevronLeft className="h-5 w-5" aria-hidden="true" /> Workforce training
      </Link>

      <div>
        <h1 className="text-3xl font-semibold">{facility.name}</h1>
        <p className="mt-1 text-base text-muted">
          {licenceTypeLabel(facility.licenseType)} · {facility.city} · {regionLabel(facility.regionId)}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatTile label="Active staff" value={summary.activeStaff} icon={<Users />} tone="info" info="Staff marked active on the centre's roster." />
        <StatTile
          label="Invited or joined"
          value={`${summary.invited} of ${summary.activeStaff}`}
          icon={<UserCheck />}
          tone="brand"
          info="Active staff invited to the CPA programme on Coursera, or already learning there."
        />
        <StatTile
          label="Courses complete"
          value={summary.percent === null ? "—" : `${summary.percent}%`}
          icon={<GraduationCap />}
          tone="success"
          info="Recommended courses completed by active staff. Specializations are counted separately. The course list is a sample, to be confirmed by the CPA."
        />
        <StatTile
          label="To verify"
          value={summary.unverifiedManual}
          icon={<BadgeCheck />}
          tone={summary.unverifiedManual ? "warn" : "neutral"}
          info="Certificates added by the centre. They count as complete once an officer verifies them."
        />
      </div>

      {staff.length === 0 ? (
        <EmptyState icon={<Users />} title="No staff on the roster" />
      ) : (
        <div className="card overflow-hidden">
          <div className="w-full overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Staff member</th>
                  <th scope="col">Training</th>
                  {courses.map((c) => (
                    <th key={c.id} scope="col" className="align-bottom">
                      <span className="block min-w-[7rem] max-w-[9.5rem] whitespace-normal leading-snug" title={c.title}>
                        {c.title}
                      </span>
                      {c.contentType === "SPECIALIZATION" && (
                        <span className="block whitespace-normal text-xs font-normal normal-case tracking-normal text-muted">Specialization</span>
                      )}
                    </th>
                  ))}
                  <th scope="col" className="whitespace-nowrap">
                    <span className="inline-flex items-center">
                      Complete
                      <InfoTip label="About: Complete" align="end">
                        Courses only. A certificate added by the centre counts once an officer verifies it.
                      </InfoTip>
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {staff.map((s) => {
                  const sum = staffSummary(s, allCourses);
                  const byCourse = new Map(s.records.map((r) => [r.courseId, r]));
                  const left = s.status !== "ACTIVE";
                  return (
                    <tr key={s.id} className={left ? "text-muted" : undefined}>
                      <td>
                        <span className={left ? "whitespace-nowrap font-semibold" : "whitespace-nowrap font-semibold text-foreground"}>{s.fullName}</span>
                        <div className="text-sm text-muted">
                          {label(POSITION_LABEL, s.position)}
                          {left && " · Left"}
                        </div>
                      </td>
                      <td>
                        <Badge tone={TRAINING_STATE_TONE[s.trainingState] ?? "neutral"} dot>
                          {label(TRAINING_STATE_LABEL, s.trainingState)}
                        </Badge>
                      </td>
                      {courses.map((c) => (
                        <td key={c.id}>
                          <CourseCell course={c} position={s.position} record={byCourse.get(c.id)} />
                        </td>
                      ))}
                      <td>
                        <PercentBar value={sum.percent} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
