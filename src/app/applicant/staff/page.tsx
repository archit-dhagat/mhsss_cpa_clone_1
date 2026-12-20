import Link from "next/link";
import { Building2, FilePlus } from "lucide-react";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/db";
import { facilityScope } from "@/lib/scope";
import { appliesToPosition, centreSummary, staffSummary } from "@/lib/training/summary";
import { ROSTER_TEMPLATE_HEADER } from "@/lib/training/csv";
import { EmptyState } from "@/components/ui/empty-state";
import { InfoTip } from "@/components/ui/InfoTip";
import { courseProgressState } from "@/app/api/training/staff/_lib/rules";
import { CentreRoster, type RosterCentre, type RosterCourse, type RosterStaff } from "./CentreRoster";

export const dynamic = "force-dynamic";

const POSITION_ORDER = ["DIRECTOR", "CAREGIVER", "ASSISTANT", "COOK", "OTHER"];

export default async function StaffAndTrainingPage() {
  const session = (await getSession())!;

  const [facilities, courses] = await Promise.all([
    prisma.facility.findMany({
      // Active centres, plus any other centre that still has staff on file.
      where: { AND: [facilityScope(session), { OR: [{ status: "ACTIVE" }, { staff: { some: {} } }] }] },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        status: true,
        region: { select: { number: true, name: true } },
        staff: {
          orderBy: { fullName: "asc" },
          select: {
            id: true,
            facilityId: true,
            fullName: true,
            email: true,
            phone: true,
            position: true,
            status: true,
            startedAt: true,
            endedAt: true,
            trainingState: true,
            invitedAt: true,
            records: {
              select: { courseId: true, overallProgress: true, isCompleted: true, source: true, verifiedById: true, verifyUrl: true },
            },
          },
        },
      },
    }),
    prisma.trainingCourse.findMany({
      orderBy: [{ contentType: "asc" }, { title: "asc" }],
      select: { id: true, title: true, url: true, contentType: true, recommended: true, positions: true, approxHours: true },
    }),
  ]);

  const courseList: RosterCourse[] = courses.map((c) => ({ id: c.id, title: c.title, contentType: c.contentType }));
  const hasActive = facilities.some((f) => f.status === "ACTIVE");

  const centres: RosterCentre[] = facilities.map((f) => {
    const sum = centreSummary(f.id, f.staff, courses);
    const staff: RosterStaff[] = f.staff
      .map((s) => {
        const byCourse = new Map(s.records.map((r) => [r.courseId, r]));
        const own = staffSummary(s, courses);
        // Recommended content for this position, then any other course with a record.
        const shown = courses.filter((c) => byCourse.has(c.id) || appliesToPosition(c, s.position));
        return {
          id: s.id,
          fullName: s.fullName,
          email: s.email,
          phone: s.phone,
          position: s.position,
          status: s.status,
          startedAt: s.startedAt.toISOString().slice(0, 10),
          endedAt: s.endedAt ? s.endedAt.toISOString().slice(0, 10) : null,
          trainingState: s.trainingState,
          completed: own.completed,
          applicable: own.applicable,
          percent: own.percent,
          averageProgress: own.averageProgress,
          unverified: own.unverifiedManual,
          courses: shown.map((c) => {
            const r = byCourse.get(c.id);
            return {
              courseId: c.id,
              title: c.title,
              url: c.url,
              contentType: c.contentType,
              approxHours: c.approxHours,
              state: courseProgressState(r),
              progress: r && c.contentType === "COURSE" ? r.overallProgress : null,
              verifyUrl: r?.verifyUrl ?? null,
            };
          }),
        };
      })
      .sort(
        (a, b) =>
          Number(a.status !== "ACTIVE") - Number(b.status !== "ACTIVE") ||
          POSITION_ORDER.indexOf(a.position) - POSITION_ORDER.indexOf(b.position) ||
          a.fullName.localeCompare(b.fullName)
      );

    return {
      id: f.id,
      name: f.name,
      status: f.status,
      region: f.region ? `Region ${f.region.number} · ${f.region.name}` : "",
      activeStaff: sum.activeStaff,
      invited: sum.invited,
      percent: sum.percent,
      unverified: sum.unverifiedManual,
      staff,
    };
  });

  return (
    <div className="space-y-8">
      <h1 className="flex items-center gap-1 text-display-sm">
        Staff and training
        <InfoTip label="About staff and training">
          Keep your centre&apos;s staff list up to date and invite staff to free online courses on Coursera. The CPA can see
          course progress for your centres.
        </InfoTip>
      </h1>

      {!hasActive && (
        <EmptyState
          icon={<Building2 />}
          title="You have no active centre"
          info="Staff can be added once a centre holds an active licence."
          action={
            <Link href="/applicant" className="btn-outline h-12">
              <FilePlus className="h-5 w-5" aria-hidden="true" />
              Go to your applications
            </Link>
          }
        />
      )}

      {centres.map((c) => (
        <CentreRoster
          key={c.id}
          centre={c}
          courses={courseList}
          templateHeader={ROSTER_TEMPLATE_HEADER}
          canImport={session.role === "APPLICANT"}
          canAddCertificate={session.role === "APPLICANT"}
        />
      ))}
    </div>
  );
}
