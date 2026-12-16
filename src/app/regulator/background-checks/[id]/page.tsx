import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, FileText, Fingerprint, Search, ShieldCheck, ShieldAlert, Gavel } from "lucide-react";
import { prisma } from "@/lib/db";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtDate, fmtDateTime } from "@/lib/format";

const STAGES = [
  { key: "APPLICATION_SUBMITTED", label: "Application", icon: <FileText className="h-4 w-4" /> },
  { key: "BIOMETRICS_CAPTURED", label: "Biometrics", icon: <Fingerprint className="h-4 w-4" /> },
  { key: "SEARCHES_IN_PROGRESS", label: "Searches", icon: <Search className="h-4 w-4" /> },
  { key: "DETERMINATION", label: "Determination", icon: <ShieldCheck className="h-4 w-4" /> },
];

const STAGE_INDEX: Record<string, number> = {
  APPLICATION_SUBMITTED: 0,
  DIRECTOR_APPROVAL_PENDING: 0,
  LIVESCAN_SCHEDULED: 1,
  BIOMETRICS_CAPTURED: 1,
  SEARCHES_IN_PROGRESS: 2,
  DETERMINATION_NATIONAL: 3,
  DETERMINATION_COMPREHENSIVE: 3,
  UNSATISFACTORY: 3,
  APPEAL_FILED: 3,
};

export default async function BackgroundCheckDetail({ params }: { params: { id: string } }) {
  const c = await prisma.backgroundCheck.findUnique({
    where: { id: params.id },
    include: {
      subject: true,
      events: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!c) notFound();

  const stageIdx = STAGE_INDEX[c.status] ?? 0;
  const isUnsat = c.outcome === "UNSATISFACTORY";

  return (
    <div className="space-y-6">
      <Link href="/regulator/background-checks" className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-navy-900">
        <ChevronLeft className="h-4 w-4" /> Back to background checks
      </Link>

      <div className="card">
        <div className="card-body">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Background check</div>
              <h1 className="text-2xl font-bold flex items-center gap-3">
                {c.subject.name}
                <GenericBadge tone={isUnsat ? "danger" : c.outcome === "SATISFACTORY" ? "success" : "info"}>
                  {c.status.replace(/_/g, " ").toLowerCase()}
                </GenericBadge>
              </h1>
              <div className="text-sm text-slate-600 mt-1">
                {c.applicantType.replace(/_/g, " ").toLowerCase()} · {c.subject.email}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">UEID</div>
              <div className="font-mono text-sm">{c.ueid ?? "—"}</div>
              <div className="text-xs text-slate-500 mt-1">via {c.vendor}</div>
            </div>
          </div>

          {/* Pipeline */}
          <div className="mt-6 flex items-center">
            {STAGES.map((stage, i) => {
              const done = !isUnsat && stageIdx > i;
              const current = stageIdx === i;
              return (
                <div key={stage.key} className="flex-1 flex items-center">
                  <div className="flex flex-col items-center flex-1">
                    <div
                      className={[
                        "h-9 w-9 rounded-full flex items-center justify-center",
                        done ? "bg-emerald-600 text-white" : "",
                        current ? "bg-navy-900 text-white ring-4 ring-navy-100" : "",
                        !done && !current ? "bg-slate-200 text-slate-500" : "",
                      ].join(" ")}
                    >
                      {stage.icon}
                    </div>
                    <div className={`mt-1 text-xs font-medium ${current ? "text-navy-900" : done ? "text-emerald-700" : "text-slate-500"}`}>
                      {stage.label}
                    </div>
                  </div>
                  {i < STAGES.length - 1 && (
                    <div className={`h-0.5 flex-1 mb-5 -mx-1 ${done ? "bg-emerald-600" : "bg-slate-200"}`} />
                  )}
                </div>
              );
            })}
          </div>

          {/* Outcome banner */}
          {isUnsat && (
            <div className="mt-6 p-4 rounded-md bg-red-50 border border-red-200">
              <div className="flex items-start gap-2">
                <ShieldAlert className="h-5 w-5 text-red-700 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-red-800">Unsatisfactory determination</div>
                  <div className="text-sm text-red-700 mt-1">{c.reasonText ?? "—"}</div>
                  {c.appealEligible && (
                    <div className="mt-2 text-sm flex items-center gap-2">
                      <Gavel className="h-3.5 w-3.5" />
                      <span className="text-red-800 font-semibold">Mitigable — applicant may file appeal at OSAH.</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {c.outcome === "SATISFACTORY" && (
            <div className="mt-6 p-4 rounded-md bg-emerald-50 border border-emerald-200">
              <div className="flex items-start gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-700 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-emerald-800">
                    {c.determinationType === "COMPREHENSIVE" ? "Comprehensive Background Check — Satisfactory" : "National Fingerprint Records Check — Satisfactory"}
                  </div>
                  <div className="text-sm text-emerald-700 mt-1">
                    Decided {fmtDate(c.decidedAt)} · Expires {fmtDate(c.expiresAt)}
                    {c.determinationType === "NATIONAL" && " (45-day validity, provisional employment)"}
                    {c.determinationType === "COMPREHENSIVE" && " (5-year validity, full employment)"}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 card">
          <div className="card-header"><h3 className="font-bold">Searches performed</h3></div>
          <div className="card-body">
            <ul className="space-y-2 text-sm">
              {[
                "FBI Next Generation Identification (NGI) — fingerprint criminal history",
                "State NGI — state fingerprint criminal history",
                "National Sex Offender Registry (NCIC)",
                "Georgia Sex Offender Registry",
                "GA DHS IONS child abuse database",
                "Out-of-state criminal history (if applicable)",
                "Out-of-state child abuse registries (if applicable)",
              ].map((s, i) => (
                <li key={i} className="flex items-center gap-2 border-b border-slate-100 pb-2 last:border-0">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      isUnsat || c.outcome === "SATISFACTORY"
                        ? "bg-emerald-500"
                        : stageIdx >= 2
                        ? "bg-amber-400 animate-pulse"
                        : "bg-slate-300"
                    }`}
                  />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><h3 className="font-bold">Activity</h3></div>
          <div className="card-body">
            <ol className="relative border-l border-slate-200 ml-3 space-y-3">
              {c.events.map((e) => (
                <li key={e.id} className="ml-3">
                  <span className="absolute -left-[5px] h-2 w-2 rounded-full bg-navy-700" />
                  <div className="text-xs text-slate-500">{fmtDateTime(e.createdAt)}</div>
                  <div className="text-sm font-medium">{e.eventType.replace(/_/g, " ").toLowerCase()}</div>
                  {e.note && <div className="text-xs text-slate-600 italic mt-0.5">{e.note}</div>}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
