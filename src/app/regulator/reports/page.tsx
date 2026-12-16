import Link from "next/link";
import { ChevronRight, BarChart3, FileBarChart } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { adverseActionScope, applicationScope, facilityScope, licenceScope } from "@/lib/scope";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtMoney } from "@/lib/format";

export default async function ReportsHome() {
  const session = (await getSession())!;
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
  ] = await Promise.all([
    prisma.application.count({ where: applicationScope(session) }),
    prisma.license.count({ where: { ...licenceScope(session), status: "ACTIVE" } }),
    prisma.facility.count({ where: { ...facilityScope(session), status: "ACTIVE" } }),
    prisma.application.count({ where: { ...applicationScope(session), status: { in: ["SUBMITTED", "UNDER_REVIEW", "DOCS_REQUESTED"] } } }),
    prisma.capsApplication.count(),
    prisma.capsApplication.count({ where: { status: "APPROVED" } }),
    prisma.capsPayment.aggregate({ _sum: { amount: true } }),
    prisma.backgroundCheck.count(),
    prisma.backgroundCheck.count({ where: { outcome: "UNSATISFACTORY" } }),
    prisma.adverseAction.count({ where: { ...adverseActionScope(session), resolvedAt: null } }),
    prisma.adverseAction.count({ where: { ...adverseActionScope(session), resolvedAt: { not: null } } }),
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
        <Stat label="Background checks total" value={String(bgChecksTotal)} />
        <Stat label="Unsatisfactory CRCs" value={String(bgChecksUnsat)} tone="danger" />
        <Stat label="Open AA cases" value={String(aaOpen)} tone="warn" />
      </div>

      {/* Reports menu */}
      <section>
        <h2 className="text-lg font-bold mb-3">Federal & state reports</h2>
        <div className="grid grid-cols-2 gap-4">
          <ReportCard
            href="#"
            title="Family subsidy payments"
            body="Provider payments by month, by region, by license type."
            cadence="Monthly"
          />
        </div>
      </section>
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
