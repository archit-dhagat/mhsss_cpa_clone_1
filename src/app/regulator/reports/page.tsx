import Link from "next/link";
import { ChevronRight, BarChart3, FileBarChart, Download } from "lucide-react";
import { prisma } from "@/lib/db";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtDate, fmtMoney } from "@/lib/format";

export default async function ReportsHome() {
  const [
    totalApps,
    totalLicenses,
    totalFacilities,
    submittedApps,
    capsTotalApps,
    capsApproved,
    capsPaymentsTotal,
    bgChecksTotal,
    bgChecksUnsat,
    aaOpen,
    aaClosed,
    qrRated,
    qrAvgScore,
    snapshot,
  ] = await Promise.all([
    prisma.application.count(),
    prisma.license.count({ where: { status: "ACTIVE" } }),
    prisma.facility.count({ where: { status: "ACTIVE" } }),
    prisma.application.count({ where: { status: { in: ["SUBMITTED", "UNDER_REVIEW", "DOCS_REQUESTED"] } } }),
    prisma.capsApplication.count(),
    prisma.capsApplication.count({ where: { status: "APPROVED" } }),
    prisma.capsPayment.aggregate({ _sum: { amount: true } }),
    prisma.backgroundCheck.count(),
    prisma.backgroundCheck.count({ where: { outcome: "UNSATISFACTORY" } }),
    prisma.adverseAction.count({ where: { resolvedAt: null } }),
    prisma.adverseAction.count({ where: { resolvedAt: { not: null } } }),
    prisma.qualityPortfolio.count({ where: { status: "RATED" } }),
    prisma.qualityPortfolio.aggregate({ _avg: { totalScore: true }, where: { status: "RATED" } }),
    prisma.reportSnapshot.findFirst({ where: { reportType: "CCDBG_PERFORMANCE" }, orderBy: { generatedAt: "desc" } }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <BarChart3 className="h-7 w-7 text-accent-500" /> Reports & analytics
        </h1>
        <p className="text-slate-600 mt-1">Operational dashboards and federal-reporting exports.</p>
      </div>

      {/* Top-line metrics */}
      <div className="grid grid-cols-4 gap-3">
        <Stat label="Active facilities" value={String(totalFacilities)} />
        <Stat label="Active licenses" value={String(totalLicenses)} />
        <Stat label="Apps in pipeline" value={String(submittedApps)} />
        <Stat label="Apps total YTD" value={String(totalApps)} />
        <Stat label="CFS cases approved" value={String(capsApproved)} />
        <Stat label="CFS cases total" value={String(capsTotalApps)} />
        <Stat label="CFS paid (YTD)" value={fmtMoney(capsPaymentsTotal._sum.amount ?? 0)} />
        <Stat label="QR rated" value={String(qrRated)} />
        <Stat label="Avg QR score" value={qrAvgScore._avg.totalScore?.toFixed(1) ?? "—"} />
        <Stat label="Background checks total" value={String(bgChecksTotal)} />
        <Stat label="Unsatisfactory CRCs" value={String(bgChecksUnsat)} tone="danger" />
        <Stat label="Open AA cases" value={String(aaOpen)} tone="warn" />
      </div>

      {/* Reports menu */}
      <section>
        <h2 className="text-lg font-bold mb-3">Federal & state reports</h2>
        <div className="grid grid-cols-2 gap-4">
          <ReportCard
            href="/regulator/reports/ccdbg"
            title="CCDBG performance report"
            body="Annual federal report to ACF / OCC: licensed providers, comprehensive background-check coverage, monitoring frequency, child outcomes."
            cadence="Annual · ACF-700"
          />
          <ReportCard
            href="#"
            title="Quality Rated public roll-up"
            body="Star distribution by region, year-over-year change, providers in TA pipeline."
            cadence="Quarterly"
          />
          <ReportCard
            href="#"
            title="Family subsidy payments"
            body="Provider payments by month, by region, by license type, by Quality Rated tier."
            cadence="Monthly"
          />
          <ReportCard
            href="#"
            title="Pre-K enrollment & attendance"
            body="Class roster, daily attendance, per-pupil grant reconciliation."
            cadence="Monthly"
          />
        </div>
      </section>

      {/* Snapshot of most recent CCDBG metrics */}
      {snapshot && (
        <section>
          <h2 className="text-lg font-bold mb-3">Latest CCDBG snapshot</h2>
          <div className="card">
            <div className="card-header">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-bold">{snapshot.periodLabel}</h3>
                  <div className="text-xs text-slate-500 mt-0.5">Generated {fmtDate(snapshot.generatedAt)}</div>
                </div>
                <button className="btn-outline" disabled>
                  <Download className="h-4 w-4" /> Export
                </button>
              </div>
            </div>
            <div className="card-body">
              <SnapshotMetrics json={snapshot.metricsJson} />
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function Stat({ label, value, tone = "neutral" }: { label: string; value: string; tone?: "neutral" | "danger" | "warn" | "success" }) {
  const colors = {
    neutral: "text-slate-700 bg-white border-slate-200",
    danger: "text-red-700 bg-red-50 border-red-200",
    warn: "text-amber-700 bg-amber-50 border-amber-200",
    success: "text-emerald-700 bg-emerald-50 border-emerald-200",
  };
  return (
    <div className={`rounded-lg border p-3 ${colors[tone]}`}>
      <div className="text-[11px] uppercase tracking-wider font-semibold opacity-80">{label}</div>
      <div className="text-2xl font-bold mt-1">{value}</div>
    </div>
  );
}

function ReportCard({ href, title, body, cadence }: { href: string; title: string; body: string; cadence: string }) {
  return (
    <Link href={href} className="card card-body group hover:border-accent-500 transition">
      <div className="flex items-start justify-between">
        <div>
          <div className="font-bold text-navy-900 inline-flex items-center gap-2">
            <FileBarChart className="h-4 w-4 text-accent-500" /> {title}
          </div>
          <div className="text-sm text-slate-600 mt-1">{body}</div>
        </div>
        <ChevronRight className="h-4 w-4 text-slate-400 group-hover:translate-x-1 transition" />
      </div>
      <div className="mt-3">
        <GenericBadge tone="neutral">{cadence}</GenericBadge>
      </div>
    </Link>
  );
}

function SnapshotMetrics({ json }: { json: string }) {
  let metrics: Record<string, any> = {};
  try {
    metrics = JSON.parse(json);
  } catch {}
  const rows: [string, string][] = [
    ["Licensed facilities", String(metrics.licensedFacilities ?? "—")],
    ["Applications in pipeline", String(metrics.applicationsInPipeline ?? "—")],
    ["CRC completion rate", metrics.crcCompletionRate != null ? `${(metrics.crcCompletionRate * 100).toFixed(0)}%` : "—"],
    ["CRC avg days to determination", String(metrics.crcAvgDaysToDetermination ?? "—")],
    ["Families served (CFS)", String(metrics.capsFamiliesServed ?? "—")],
    ["Children served (CFS)", String(metrics.capsChildrenServed ?? "—")],
    ["Avg family fee", `$${metrics.capsAvgFamilyFee ?? 0}`],
    ["Rated facilities", String(metrics.ratedFacilitiesCount ?? "—")],
    ["Rated %", metrics.ratedFacilitiesPct != null ? `${(metrics.ratedFacilitiesPct * 100).toFixed(0)}%` : "—"],
    ["Avg inspection score", String(metrics.avgInspectionScore ?? "—")],
    ["Adverse actions open", String(metrics.adverseActionsOpen ?? "—")],
    ["Adverse actions closed", String(metrics.adverseActionsClosed ?? "—")],
    ["Fines collected YTD", `$${metrics.finesCollectedYTD ?? 0}`],
  ];
  return (
    <dl className="grid grid-cols-3 gap-x-6 gap-y-3">
      {rows.map(([label, value]) => (
        <div key={label} className="border-b border-slate-100 pb-2">
          <dt className="text-xs uppercase tracking-wider text-slate-500 font-semibold">{label}</dt>
          <dd className="text-lg font-bold text-navy-900">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
