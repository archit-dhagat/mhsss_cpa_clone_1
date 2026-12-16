import Link from "next/link";
import {
  ChevronRight,
  Sparkles,
  Download,
  Building2,
  GraduationCap,
  CircleDollarSign,
  ListChecks,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { scoreStateLive } from "@/lib/nieer-server";
import {
  NieerHeadlineScore,
  NieerBenchmarkGrid,
  NieerBenchmarkDetail,
} from "@/components/NieerScorecard";
import { fundingMap } from "@/lib/nieer";
import { fmtMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function RegulatorNieerDashboard() {
  const card = await scoreStateLive();
  const funding = fundingMap(card);

  const tenant = await prisma.tenant.findFirst({ orderBy: { createdAt: "asc" } });
  const siteRows = await prisma.preKSite.findMany({
    include: {
      facility: true,
      classes: true,
    },
  });

  const totalUnlocked = funding
    .filter((f) => f.unlockedByMet.length > 0 && f.fy26AmountUsd != null)
    .reduce((s, f) => s + (f.fy26AmountUsd ?? 0), 0);
  const totalBlocked = funding
    .filter((f) => f.blockedBy.length > 0 && f.fy26AmountUsd != null)
    .reduce((s, f) => s + (f.fy26AmountUsd ?? 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Sparkles className="h-7 w-7 text-accent-500" /> NIEER Readiness
          </h1>
          <p className="text-slate-600 mt-1">
            Live projection of {tenant?.name}&apos;s State of Preschool Yearbook score, computed
            from every credential, observation, screening, and PD record in CCS.
          </p>
        </div>
        <div className="flex gap-2">
          <a className="btn-outline" href="/api/nieer/export?format=csv">
            <Download className="h-4 w-4" /> CSV
          </a>
          <a className="btn-primary" href="/api/nieer/export?format=json">
            <Download className="h-4 w-4" /> Yearbook export
          </a>
        </div>
      </div>

      {/* Headline + KPIs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <div className="lg:col-span-2">
          <NieerHeadlineScore card={card} size="lg" />
        </div>
        <div className="grid grid-cols-1 gap-3">
          <div className="card card-body">
            <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold inline-flex items-center gap-1">
              <CircleDollarSign className="h-3 w-3" /> Funding unlocked
            </div>
            <div className="text-2xl font-bold text-emerald-700 mt-1">{fmtMoney(totalUnlocked)}</div>
            <div className="text-xs text-slate-500">
              Federal/state programs whose rubrics already reward your met benchmarks
            </div>
          </div>
          <div className="card card-body">
            <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold inline-flex items-center gap-1">
              <CircleDollarSign className="h-3 w-3" /> Funding at risk
            </div>
            <div className="text-2xl font-bold text-red-700 mt-1">{fmtMoney(totalBlocked)}</div>
            <div className="text-xs text-slate-500">
              Programs where unmet benchmarks weaken the application
            </div>
          </div>
        </div>
      </div>

      {/* Benchmark grid */}
      <section>
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
          <ListChecks className="h-5 w-5 text-slate-500" /> The 10 NIEER benchmarks
        </h2>
        <NieerBenchmarkGrid card={card} />
      </section>

      {/* Sites table */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-slate-500" /> Pre-K sites · per-site readiness
          </h2>
          <Link className="text-sm text-navy-700 hover:underline" href="/regulator/nieer/funding">
            View funding map
            <ChevronRight className="inline h-3 w-3" />
          </Link>
        </div>
        <div className="card overflow-hidden">
          <table className="table">
            <thead>
              <tr>
                <th>Site</th>
                <th>Facility</th>
                <th>Classes</th>
                <th>Status</th>
                <th className="text-right">Scorecard</th>
              </tr>
            </thead>
            <tbody>
              {siteRows.map((s) => (
                <tr key={s.id}>
                  <td className="font-medium text-navy-900">{s.siteName}</td>
                  <td>
                    <span className="inline-flex items-center gap-1">
                      <Building2 className="h-3 w-3 text-slate-400" /> {s.facility.name}
                    </span>
                  </td>
                  <td>{s.classes.length}</td>
                  <td>{s.status}</td>
                  <td className="text-right">
                    <Link
                      href={`/regulator/nieer/site/${s.id}`}
                      className="text-navy-700 hover:underline inline-flex items-center"
                    >
                      Open <ChevronRight className="h-3 w-3" />
                    </Link>
                  </td>
                </tr>
              ))}
              {siteRows.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center text-slate-500 py-6">
                    No Pre-K sites yet — add one to begin scoring.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Drill-down */}
      <section>
        <h2 className="text-lg font-bold mb-3">Benchmark detail</h2>
        <NieerBenchmarkDetail card={card} />
      </section>
    </div>
  );
}
