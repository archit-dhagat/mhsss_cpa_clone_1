import { notFound } from "next/navigation";
import { Prisma } from "@prisma/client";
import { pageSession } from "@/app/regulator/_lib/session";
import { prisma } from "@/lib/db";
import { getProvider, providerName, type ProviderName } from "@/lib/training/provider";
import { normaliseContentId } from "@/lib/training/match";
import { fmtDateTime } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { InfoTip } from "@/components/ui/InfoTip";
import { openEntries } from "./_lib/unmatched";
import { ImportReport, SyncNow } from "./TrainingActions";
import { UnmatchedTable, type UnmatchedRow } from "./UnmatchedTable";
import { CoursesTable, type CourseRow } from "./CoursesTable";

export const dynamic = "force-dynamic";

const PROVIDER_LABEL: Record<ProviderName, string> = {
  mock: "Demo (mock)",
  csv: "CSV import",
  "coursera-api": "Coursera API",
};

type Run = { startedAt: Date; finishedAt: Date | null; rowsRead: number; rowsMatched: number; rowsUnmatched: number; error: string | null } | null;

const runTime = (r: Run, never: string) => (r ? fmtDateTime(r.finishedAt ?? r.startedAt) : never);
const runRows = (r: Run) => (r ? `${r.rowsRead} read · ${r.rowsMatched} matched · ${r.rowsUnmatched} unmatched` : "—");

function RunError({ run, what }: { run: Run; what: string }) {
  if (!run?.error) return null;
  return (
    <p className="rounded-md border border-warning-200 bg-warning-50 px-3 py-2.5 text-base text-warning-700">
      Last {what} failed: {run.error}
    </p>
  );
}

async function connection() {
  let name: ProviderName | null = null;
  try {
    name = providerName();
    const status = await getProvider().status();
    return { name, label: PROVIDER_LABEL[name], connected: status.connected, detail: status.detail ?? null, error: null as string | null };
  } catch (e) {
    return {
      name,
      label: name ? PROVIDER_LABEL[name] : "Not configured",
      connected: false,
      detail: null,
      error: e instanceof Error ? e.message : "The training provider is not configured.",
    };
  }
}

export default async function AdminTrainingPage() {
  const session = await pageSession();
  if (session.role !== "ADMIN") notFound();

  const [conn, lastSync, lastImport, runsWithRows, courses] = await Promise.all([
    connection(),
    prisma.trainingSyncRun.findFirst({ where: { mode: { in: ["MOCK", "API"] } }, orderBy: { startedAt: "desc" } }),
    prisma.trainingSyncRun.findFirst({ where: { mode: "CSV" }, orderBy: { startedAt: "desc" } }),
    prisma.trainingSyncRun.findMany({
      where: { unmatched: { not: Prisma.DbNull } },
      orderBy: { startedAt: "desc" },
      take: 50,
      select: { id: true, unmatched: true },
    }),
    prisma.trainingCourse.findMany({ orderBy: [{ contentType: "asc" }, { title: "asc" }] }),
  ]);

  const open = openEntries(runsWithRows).slice(0, 100);
  const staffIds = [...new Set(open.map((o) => o.entry.suggestion?.staffId).filter((x): x is string => !!x))];
  const suggested = staffIds.length
    ? await prisma.centreStaff.findMany({
        where: { id: { in: staffIds } },
        select: { id: true, fullName: true, facility: { select: { name: true } } },
      })
    : [];
  const staffById = new Map(suggested.map((s) => [s.id, s]));
  const courseByContent = new Map(courses.map((c) => [normaliseContentId(c.contentId), c]));

  // Only what the table shows: no learner email goes to the browser.
  const unmatched: UnmatchedRow[] = open.map((o) => {
    const s = o.entry.suggestion ? staffById.get(o.entry.suggestion.staffId) : undefined;
    const course = courseByContent.get(normaliseContentId(o.entry.row.contentId));
    return {
      runId: o.runId,
      index: o.index,
      fingerprint: o.fingerprint,
      externalId: o.entry.row.externalId ?? "",
      contentId: o.entry.row.contentId,
      courseTitle: course?.title ?? null,
      reason: o.entry.reason,
      suggestion: s ? { name: s.fullName, centre: s.facility.name } : null,
    };
  });

  const courseRows: CourseRow[] = courses.map((c) => ({
    id: c.id,
    title: c.title,
    contentType: c.contentType,
    url: c.url,
    recommended: c.recommended,
    positions: (c.positions ?? "").split(",").map((p) => p.trim()).filter(Boolean),
    dueWithinDays: c.dueWithinDays,
  }));

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-semibold">Training</h1>

      <div className="grid items-stretch gap-4 lg:grid-cols-2">
        <section className="card flex h-full flex-col" aria-labelledby="conn-heading">
          <div className="card-body flex flex-1 flex-col gap-5">
            <div className="flex items-start justify-between gap-3">
              <h2 id="conn-heading" className="flex items-center text-xl font-semibold">
                Connection
                <InfoTip label="About: Connection">
                  The demo provider stands in for Coursera and moves progress forward on each sync. The Coursera API link needs the
                  agency&apos;s credentials and agreement.
                </InfoTip>
              </h2>
              <Badge tone={conn.connected ? "success" : "danger"} dot>
                {conn.connected ? "Connected" : "Not connected"}
              </Badge>
            </div>
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <Fact label="Provider" value={conn.label} />
              <Fact label="Last sync" value={runTime(lastSync, "Never")} />
              <div className="sm:col-span-2">
                <Fact label="Rows" value={runRows(lastSync)} tabular />
              </div>
            </dl>
            {conn.error && (
              <p role="alert" className="rounded-md border border-danger-200 bg-danger-50 px-3 py-2.5 text-base text-danger-700">
                {conn.error}
              </p>
            )}
            <RunError run={lastSync} what="sync" />
            <div className="mt-auto">
              <SyncNow disabled={conn.name !== "mock" || !!conn.error} />
            </div>
          </div>
        </section>

        <section className="card flex h-full flex-col" aria-labelledby="import-heading">
          <div className="card-body flex flex-1 flex-col gap-5">
            <h2 id="import-heading" className="flex items-center text-xl font-semibold">
              Import Coursera report (CSV)
              <InfoTip label="About: Import Coursera report">
                Coursera&apos;s enrolment report export. Columns: External Id (or Email), Content Id or course slug, Overall Progress,
                Completed, Completion Time, Last Activity Time. Nothing is imported if any line has an error. Rows are matched on the
                External Id only; an email match waits for confirmation below.
              </InfoTip>
            </h2>
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <Fact label="Last import" value={runTime(lastImport, "Never")} />
              <div className="hidden sm:block" aria-hidden="true" />
              <div className="sm:col-span-2">
                <Fact label="Rows" value={runRows(lastImport)} tabular />
              </div>
            </dl>
            <RunError run={lastImport} what="import" />
            <div className="mt-auto">
              <ImportReport />
            </div>
          </div>
        </section>
      </div>

      <section className="space-y-3" aria-labelledby="unmatched-heading">
        <h2 id="unmatched-heading" className="flex items-center text-xl font-semibold">
          Unmatched rows
          {unmatched.length > 0 && <span className="tabular ml-2 text-base font-normal text-muted">{unmatched.length}</span>}
          <InfoTip label="About: Unmatched rows">
            Rows whose External Id is not on any centre roster, for example a learner trained under another programme. When the
            email matches one staff member it is suggested here; nothing is applied until you confirm it.
          </InfoTip>
        </h2>
        <UnmatchedTable rows={unmatched} />
      </section>

      <section className="space-y-3" aria-labelledby="courses-heading">
        <h2 id="courses-heading" className="flex items-center text-xl font-semibold">
          Recommended courses
          <InfoTip label="About: Recommended courses">
            Sample list and settings, to be confirmed by the CPA. Training is shown for information and is not a licence condition.
            No positions selected means every position.
          </InfoTip>
        </h2>
        <CoursesTable courses={courseRows} />
      </section>
    </div>
  );
}

function Fact({ label, value, tabular }: { label: string; value: string; tabular?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={tabular ? "tabular mt-0.5 break-words text-base text-foreground" : "mt-0.5 break-words text-base text-foreground"}>{value}</dd>
    </div>
  );
}
