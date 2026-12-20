import { notFound } from "next/navigation";
import { Download, Building2, Users, GraduationCap, BadgeCheck } from "lucide-react";
import { pageSession } from "@/app/regulator/_lib/session";
import { prisma } from "@/lib/db";
import { staffScope } from "@/lib/scope";
import { findRegion } from "@/lib/guyana";
import { centreSummaries } from "@/lib/training/summary";
import { StatTile } from "@/components/ui/stat-tile";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/ui/empty-state";
import { RecordList } from "@/components/staff/RecordList";
import { RECORD_SUMMARY_SELECT, TRAINING_OFFICER_ROLES, toVerifyWhere, trainingCourses } from "./_lib/data";
import { CertificateLink, PercentBar } from "./_lib/ui";
import { VerifyButton } from "./VerifyButton";

export const dynamic = "force-dynamic";

const regionNumber = (id: string) => findRegion(id)?.number ?? 0;

export default async function WorkforceTrainingPage({ searchParams }: { searchParams: { tab?: string } }) {
  const session = await pageSession();
  if (!(TRAINING_OFFICER_ROLES as readonly string[]).includes(session.role)) notFound();

  const [staff, courses, toVerify] = await Promise.all([
    prisma.centreStaff.findMany({
      where: staffScope(session),
      select: {
        id: true,
        facilityId: true,
        position: true,
        status: true,
        trainingState: true,
        facility: { select: { id: true, name: true, regionId: true } },
        records: { select: RECORD_SUMMARY_SELECT },
      },
    }),
    trainingCourses(),
    prisma.trainingRecord.findMany({
      where: toVerifyWhere(session),
      orderBy: { updatedAt: "asc" },
      select: {
        id: true,
        verifyUrl: true,
        source: true,
        course: { select: { title: true } },
        staff: { select: { fullName: true, facility: { select: { id: true, name: true, regionId: true } } } },
      },
    }),
  ]);

  const facilities = new Map(staff.map((s) => [s.facilityId, s.facility]));
  const summaries = centreSummaries(staff, courses)
    .map((c) => ({ ...c, facility: facilities.get(c.facilityId)! }))
    .sort(
      (a, b) =>
        regionNumber(a.facility.regionId) - regionNumber(b.facility.regionId) || a.facility.name.localeCompare(b.facility.name)
    );

  const activeStaff = summaries.reduce((n, c) => n + c.activeStaff, 0);
  const applicable = summaries.reduce((n, c) => n + c.applicable, 0);
  const completed = summaries.reduce((n, c) => n + c.completed, 0);
  const overall = applicable > 0 ? Math.round((completed / applicable) * 100) : null;
  const tab = searchParams.tab === "verify" ? "verify" : "centres";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">Workforce training</h1>
        <a href="/api/training/export" className="btn-outline" download>
          <Download className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
          Export CSV
        </a>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatTile label="Centres" value={summaries.length} icon={<Building2 />} tone="brand" info="Centres in your regions with staff on their roster." />
        <StatTile label="Active staff" value={activeStaff} icon={<Users />} tone="info" info="Staff marked active on the centre rosters." />
        <StatTile
          label="Courses complete"
          value={overall === null ? "—" : `${overall}%`}
          icon={<GraduationCap />}
          tone="success"
          info="Recommended courses completed by active staff. Specializations are counted separately. The course list is a sample, to be confirmed by the CPA."
        />
        <StatTile
          label="To verify"
          value={toVerify.length}
          icon={<BadgeCheck />}
          tone={toVerify.length ? "warn" : "neutral"}
          info="Certificates added by a centre. They count as complete once an officer verifies them."
        />
      </div>

      <Tabs defaultValue={tab}>
        <TabsList aria-label="Workforce training">
          <TabsTrigger value="centres">Centres</TabsTrigger>
          <TabsTrigger value="verify">
            To verify
            {toVerify.length > 0 && (
              <span className="tabular rounded-full bg-warning-50 px-2 text-sm font-semibold text-warning-700 ring-1 ring-inset ring-warning-200">
                {toVerify.length}
              </span>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="centres">
          <RecordList
            empty="No centres with staff"
            columns={["Active staff", "Invited or joined", "Courses complete", "To verify"]}
            rows={summaries.map((c) => ({
              id: c.facilityId,
              href: `/regulator/training/${c.facilityId}`,
              title: c.facility.name,
              subtitle: `Region ${regionNumber(c.facility.regionId) || "—"}`,
              cells: [
                <span key="a" className="tabular">{c.activeStaff}</span>,
                <span key="i" className="tabular">
                  {c.invited} of {c.activeStaff}
                </span>,
                <PercentBar key="p" value={c.percent} />,
                <span key="u" className={c.unverifiedManual ? "tabular font-semibold text-warning-700" : "tabular text-muted"}>
                  {c.unverifiedManual}
                </span>,
              ],
            }))}
          />
        </TabsContent>

        <TabsContent value="verify">
          {toVerify.length === 0 ? (
            <EmptyState icon={<BadgeCheck />} title="Nothing to verify" />
          ) : (
            <div className="card overflow-hidden">
              <div className="w-full overflow-x-auto">
                <table className="table">
                  <thead>
                    <tr>
                      <th scope="col">Staff member</th>
                      <th scope="col">Centre</th>
                      <th scope="col">Course</th>
                      <th scope="col">Certificate</th>
                      <th scope="col">
                        <span className="sr-only">Action</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {toVerify.map((r) => (
                      <tr key={r.id}>
                        <td className="font-semibold text-foreground">{r.staff.fullName}</td>
                        <td>
                          {r.staff.facility.name}
                          <div className="text-sm text-muted">Region {regionNumber(r.staff.facility.regionId) || "—"}</div>
                        </td>
                        <td>{r.course.title}</td>
                        <td>
                          <CertificateLink url={r.verifyUrl} />
                        </td>
                        <td className="text-right">
                          <VerifyButton recordId={r.id} staffName={r.staff.fullName} courseTitle={r.course.title} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
