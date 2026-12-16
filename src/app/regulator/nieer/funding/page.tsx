import Link from "next/link";
import { ChevronLeft, CircleDollarSign, CheckCircle2, XCircle } from "lucide-react";
import { scoreStateLive } from "@/lib/nieer-server";
import { BENCHMARK_BY_CODE, fundingMap, type BenchmarkCode } from "@/lib/nieer";
import { fmtMoney } from "@/lib/format";
import { GenericBadge } from "@/components/StatusBadge";

export const dynamic = "force-dynamic";

export default async function FundingMapPage() {
  const card = await scoreStateLive();
  const programs = fundingMap(card);

  const totalUnlocked = programs
    .filter((p) => p.unlockedByMet.length > 0 && p.fy26AmountUsd != null)
    .reduce((s, p) => s + (p.fy26AmountUsd ?? 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/regulator/nieer" className="text-sm text-navy-700 hover:underline">
          <ChevronLeft className="inline h-3 w-3" /> NIEER Readiness
        </Link>
        <h1 className="text-3xl font-bold mt-2 flex items-center gap-2">
          <CircleDollarSign className="h-7 w-7 text-accent-500" /> Funding Opportunity Map
        </h1>
        <p className="text-slate-600 mt-1">
          Federal and state programs whose review rubrics weight specific NIEER benchmarks. Each row
          shows what your current score unlocks and what stays at risk.
        </p>
      </div>

      <div className="card card-body bg-emerald-50/60 border-emerald-200">
        <div className="text-xs uppercase tracking-wider font-semibold text-slate-600">
          NIEER score · {card.scopeLabel}
        </div>
        <div className="mt-1 flex items-baseline gap-4">
          <div className="text-4xl font-extrabold text-navy-900">
            {card.totalMet} <span className="text-slate-400 text-2xl">/ 10</span>
          </div>
          <div className="text-sm text-slate-600">
            unlocks an estimated <span className="font-bold text-emerald-700">{fmtMoney(totalUnlocked)}</span> of
            funding where your met benchmarks improve the application rubric.
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {programs.map((p) => (
          <div key={p.program.code} className="card card-body">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {p.program.agency}
                </div>
                <h2 className="text-lg font-bold text-navy-900">{p.program.name}</h2>
                {p.fy26AmountUsd != null && (
                  <div className="text-sm text-slate-600 mt-0.5">
                    FY26 program size: <span className="font-semibold">{fmtMoney(p.fy26AmountUsd)}</span>
                  </div>
                )}
              </div>
              <div className="text-right">
                <GenericBadge
                  tone={
                    p.unlockedByMet.length >= Object.keys(p.program.rationaleByBenchmark).length
                      ? "success"
                      : p.unlockedByMet.length > 0
                      ? "warn"
                      : "danger"
                  }
                >
                  {p.unlockedByMet.length}/{Object.keys(p.program.rationaleByBenchmark).length} met
                </GenericBadge>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700 mb-1 inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3" /> Unlocked
                </div>
                {p.unlockedByMet.length === 0 ? (
                  <div className="text-xs text-slate-500">No benchmarks met yet.</div>
                ) : (
                  <ul className="text-xs text-slate-700 space-y-1">
                    {p.unlockedByMet.map((c) => (
                      <li key={c}>
                        <span className="font-semibold">{BENCHMARK_BY_CODE[c as BenchmarkCode].name}</span>
                        <span className="text-slate-500"> — {p.program.rationaleByBenchmark[c as BenchmarkCode]}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-red-700 mb-1 inline-flex items-center gap-1">
                  <XCircle className="h-3 w-3" /> At risk
                </div>
                {p.blockedBy.length === 0 ? (
                  <div className="text-xs text-slate-500">All weighted benchmarks met.</div>
                ) : (
                  <ul className="text-xs text-slate-700 space-y-1">
                    {p.blockedBy.map((c) => (
                      <li key={c}>
                        <span className="font-semibold">{BENCHMARK_BY_CODE[c as BenchmarkCode].name}</span>
                        <span className="text-slate-500"> — {p.program.rationaleByBenchmark[c as BenchmarkCode]}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
