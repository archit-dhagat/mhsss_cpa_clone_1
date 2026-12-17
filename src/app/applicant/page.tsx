import Link from "next/link";
import { ChevronRight, FilePlus, FileText, MapPin, ScrollText, Timer } from "lucide-react";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/db";
import { StatusBadge } from "@/components/StatusBadge";
import { ProgressTrack } from "@/components/ProgressTrack";
import { EmptyState } from "@/components/ui/empty-state";
import { StatTile } from "@/components/ui/stat-tile";
import { fmtDate, fmtRelative } from "@/lib/format";
import { licenceTypeLabel } from "@/lib/guyana";
import { getDraftSummary } from "@/lib/drafts-server";
import { DraftCard } from "@/components/drafts/DraftCard";
import { LICENSED_STATUSES, TERMINAL_STATUSES, type AppStatus } from "@/lib/statuses";

export const dynamic = "force-dynamic";

export default async function ApplicantDashboard() {
  const session = (await getSession())!;
  const applications = await prisma.application.findMany({
    where: { applicantId: session.userId },
    orderBy: { updatedAt: "desc" },
    include: { license: true, region: true },
  });

  const draft = await getDraftSummary(session.userId, "LICENCE");

  const isClosed = (s: string) => TERMINAL_STATUSES.includes(s as AppStatus) || s === "PROVISIONAL";
  const inProgress = applications.filter((a) => !isClosed(a.status));
  const decided = applications.filter((a) => isClosed(a.status));
  const licensed = applications.filter(
    (a) => LICENSED_STATUSES.includes(a.status as AppStatus) && a.license?.status === "ACTIVE"
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="text-display-sm">Welcome, {session.name.split(" ")[0]}</h1>
        {applications.length > 0 && !draft && (
          <Link href="/applicant/apply" className="btn-primary h-12 w-full sm:w-auto">
            <FilePlus className="h-5 w-5" aria-hidden="true" />
            Apply for a licence
          </Link>
        )}
      </div>

      {draft && <DraftCard draft={draft} />}

      {applications.length === 0 ? (
        !draft && <EmptyState
          icon={<FileText />}
          title="No applications yet"
          info="Apply for a licence to run a day care, night care or home-based care service. You can save a draft and finish later."
          action={
            <Link href="/applicant/apply" className="btn-primary h-12">
              <FilePlus className="h-5 w-5" aria-hidden="true" />
              Apply for a licence
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatTile label="In progress" value={inProgress.length} tone="info" icon={<Timer />} />
            <StatTile label="Licences" value={licensed.length} tone="success" icon={<ScrollText />} />
            <StatTile label="All applications" value={applications.length} tone="neutral" icon={<FileText />} />
          </div>

          {inProgress.length > 0 && (
            <section aria-labelledby="progress-heading">
              <h2 id="progress-heading" className="mb-4 text-xl font-semibold text-foreground">
                In progress
              </h2>
              <ul className="space-y-4">
                {inProgress.map((a) => (
                  <li key={a.id} className="card">
                    <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-semibold text-foreground">{a.centerName || "Untitled"}</h3>
                          <StatusBadge status={a.status} />
                        </div>
                        <p className="mt-1 flex flex-col gap-y-0.5 text-base text-muted sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2">
                          {a.caseNumber && (
                            <>
                              <span className="font-mono">
                                <span className="sr-only">Case number </span>
                                {a.caseNumber}
                              </span>
                              <span aria-hidden="true" className="hidden sm:inline">·</span>
                            </>
                          )}
                          <span>{licenceTypeLabel(a.licenseType)}</span>
                          <span aria-hidden="true" className="hidden sm:inline">·</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-4 w-4" aria-hidden="true" />
                            {a.city}
                            {a.region ? `, Region ${a.region.number}` : ""}
                          </span>
                          <span aria-hidden="true" className="hidden sm:inline">·</span>
                          <span>Updated {fmtRelative(a.updatedAt)}</span>
                        </p>
                      </div>
                      <Link
                        href={`/applicant/applications/${a.id}`}
                        className="btn-outline h-12 w-full shrink-0 sm:w-auto"
                      >
                        Open
                        <ChevronRight className="h-5 w-5" aria-hidden="true" />
                      </Link>
                    </div>
                    <div className="px-5 py-5 sm:px-6">
                      <ProgressTrack status={a.status} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {decided.length > 0 && (
            <section aria-labelledby="decided-heading">
              <h2 id="decided-heading" className="mb-4 text-xl font-semibold text-foreground">
                Licences and decisions
              </h2>
              <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {decided.map((a) => (
                  <li key={a.id} className="min-w-0">
                    <Link
                      href={`/applicant/applications/${a.id}`}
                      className="card group flex h-full flex-col gap-3 p-5 transition-[border-color,box-shadow] duration-150 hover:border-primary hover:shadow-md sm:p-6"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-semibold text-foreground">{a.centerName}</h3>
                        <StatusBadge status={a.status} />
                      </div>
                      <p className="text-base text-muted">
                        {a.caseNumber && (
                          <>
                            <span className="font-mono">
                              <span className="sr-only">Case number </span>
                              {a.caseNumber}
                            </span>
                            {" · "}
                          </>
                        )}
                        {licenceTypeLabel(a.licenseType)}
                        {a.region ? ` · Region ${a.region.number}` : ""}
                      </p>
                      {a.license && (
                        <dl className="mt-auto grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-1 border-t border-line pt-3 text-base">
                          <dt className="text-muted">Licence</dt>
                          <dd className="truncate text-right font-mono text-foreground">{a.license.licenseNumber}</dd>
                          {a.license.status !== "REVOKED" && (
                            <>
                              <dt className="text-muted">Expires</dt>
                              <dd className="text-right text-foreground">{fmtDate(a.license.expiresAt)}</dd>
                            </>
                          )}
                        </dl>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
