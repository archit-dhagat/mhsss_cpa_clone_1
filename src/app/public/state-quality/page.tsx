import Link from "next/link";
import { Shield, Award, ArrowLeft, CheckCircle2, AlertCircle, XCircle } from "lucide-react";
import { prisma } from "@/lib/db";
import { scoreStateLive } from "@/lib/nieer-server";
import { BENCHMARK_BY_CODE, VERDICT_TONE, type BenchmarkCode, fundingMap } from "@/lib/nieer";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtMoney } from "@/lib/format";

export const dynamic = "force-dynamic";

const VERDICT_ICON = {
  MET: <CheckCircle2 className="h-5 w-5 text-emerald-600" />,
  PARTIAL: <AlertCircle className="h-5 w-5 text-amber-600" />,
  NOT_MET: <XCircle className="h-5 w-5 text-red-600" />,
  INSUFFICIENT_DATA: <AlertCircle className="h-5 w-5 text-slate-400" />,
};

export default async function PublicStateQuality() {
  const tenant = await prisma.tenant.findFirst({ orderBy: { createdAt: "asc" } });
  const card = await scoreStateLive();
  const funding = fundingMap(card);

  const unlockedDollars = funding
    .filter((f) => f.unlockedByMet.length > 0 && f.fy26AmountUsd != null)
    .reduce((s, f) => s + (f.fy26AmountUsd ?? 0), 0);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-navy-900 text-white">
        <div className="max-w-5xl mx-auto px-6 py-5 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Shield className="h-6 w-6 text-accent-500" />
            <div>
              <div className="font-bold">Aegis</div>
              <div className="text-xs text-navy-200 -mt-0.5">Child Care Licensing</div>
            </div>
          </Link>
          <Link href="/search" className="text-sm text-navy-200 hover:text-white inline-flex items-center gap-1">
            <ArrowLeft className="h-3 w-3" /> Provider directory
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10 space-y-8">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {tenant?.agencyName}
          </div>
          <h1 className="text-4xl font-extrabold flex items-center gap-2 mt-1">
            <Award className="h-9 w-9 text-accent-500" /> {tenant?.name} Pre-K Quality Snapshot
          </h1>
          <p className="text-slate-700 mt-2 max-w-2xl">
            This page shows, in plain English, how {tenant?.name}&apos;s state-funded Pre-K program
            scores against the National Institute for Early Education Research&apos;s 10 quality
            benchmarks — computed live from every credentialed teacher, screened child, and
            classroom observation in our licensing system.
          </p>
        </div>

        {/* Headline */}
        <div className="card card-body bg-gradient-to-br from-emerald-50 to-white border-emerald-200">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="text-xs uppercase tracking-wider font-semibold text-slate-600">
                Projected NIEER score · current school year
              </div>
              <div className="text-6xl font-extrabold text-navy-900 mt-1">
                {card.totalMet}
                <span className="text-slate-400 text-3xl font-bold"> / 10</span>
              </div>
              <div className="text-sm text-slate-600 mt-1">
                {card.totalPartial} additional benchmark{card.totalPartial === 1 ? "" : "s"} partially met. Updated{" "}
                {card.computedAt.toLocaleString()}.
              </div>
            </div>
            <div className="md:text-right">
              <div className="text-xs uppercase tracking-wider font-semibold text-slate-600">
                Estimated federal funding leverage
              </div>
              <div className="text-3xl font-bold text-emerald-700 mt-1">{fmtMoney(unlockedDollars)}</div>
              <div className="text-xs text-slate-500">
                Programs whose rubrics reward our met benchmarks
              </div>
            </div>
          </div>
        </div>

        {/* The 10 benchmarks */}
        <section>
          <h2 className="text-xl font-bold mb-4">The 10 NIEER quality benchmarks</h2>
          <div className="space-y-2">
            {card.results.map((r) => {
              const meta = BENCHMARK_BY_CODE[r.code as BenchmarkCode];
              return (
                <div
                  key={r.code}
                  className="card card-body flex items-start gap-4"
                >
                  <div className="mt-1">{VERDICT_ICON[r.verdict]}</div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-bold text-navy-900">{meta.name}</h3>
                      <GenericBadge tone={VERDICT_TONE[r.verdict]}>
                        {r.verdict.replace("_", " ")}
                      </GenericBadge>
                    </div>
                    <p className="text-sm text-slate-600 mt-0.5">{meta.description}</p>
                    <p className="text-sm text-slate-800 mt-1 font-medium">{r.measure}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card card-body bg-slate-50 border-slate-200">
          <h2 className="text-lg font-bold mb-2">About this page</h2>
          <p className="text-sm text-slate-700">
            The National Institute for Early Education Research (NIEER) at Rutgers University
            publishes the annual{" "}
            <a
              href="https://nieer.org/yearbook/2024"
              target="_blank"
              rel="noreferrer"
              className="text-navy-700 underline"
            >
              State of Preschool Yearbook
            </a>{" "}
            scoring every U.S. state on 10 research-based quality benchmarks. This page mirrors
            that scoring methodology against live evidence in our licensing system — credentials,
            screenings, classroom observations, and professional-development records — so the
            ranking you see here is what {tenant?.name} would receive if the Yearbook surveyed us
            today.
          </p>
        </section>
      </main>
    </div>
  );
}
