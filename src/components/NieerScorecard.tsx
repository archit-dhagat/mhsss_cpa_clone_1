import { CheckCircle2, AlertCircle, XCircle, MinusCircle } from "lucide-react";
import {
  BENCHMARK_BY_CODE,
  VERDICT_TONE,
  type BenchmarkCode,
  type BenchmarkResult,
  type NieerScorecard as Scorecard,
  type Verdict,
} from "@/lib/nieer";
import { GenericBadge } from "@/components/StatusBadge";

const VERDICT_ICON: Record<Verdict, React.ReactNode> = {
  MET: <CheckCircle2 className="h-4 w-4 text-emerald-600" />,
  PARTIAL: <AlertCircle className="h-4 w-4 text-amber-600" />,
  NOT_MET: <XCircle className="h-4 w-4 text-red-600" />,
  INSUFFICIENT_DATA: <MinusCircle className="h-4 w-4 text-slate-400" />,
};

export function NieerHeadlineScore({
  card,
  size = "default",
}: {
  card: Scorecard;
  size?: "default" | "lg";
}) {
  const tone =
    card.totalMet >= 9 ? "success" : card.totalMet >= 6 ? "warn" : "danger";
  return (
    <div
      className={`card card-body flex items-center justify-between gap-4 ${
        tone === "success"
          ? "border-emerald-200 bg-emerald-50/60"
          : tone === "warn"
          ? "border-amber-200 bg-amber-50/60"
          : "border-red-200 bg-red-50/60"
      }`}
    >
      <div>
        <div className="text-xs uppercase tracking-wider font-semibold text-slate-600">
          NIEER projected score · {card.scopeLabel}
        </div>
        <div
          className={`mt-1 font-extrabold tracking-tight ${
            size === "lg" ? "text-6xl" : "text-4xl"
          } text-navy-900`}
        >
          {card.totalMet}
          <span className="text-slate-400 font-bold text-3xl"> / 10</span>
        </div>
        <div className="text-xs text-slate-600 mt-1">
          {card.totalPartial} additional benchmark{card.totalPartial === 1 ? "" : "s"} partially met
        </div>
      </div>
      <div className="text-right text-xs text-slate-500">
        <div>Computed {card.computedAt.toLocaleString()}</div>
        <div className="mt-0.5">Source: live evidence in CCS</div>
      </div>
    </div>
  );
}

export function NieerBenchmarkGrid({ card }: { card: Scorecard }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
      {card.results.map((r) => (
        <BenchmarkTile key={r.code} result={r} />
      ))}
    </div>
  );
}

function BenchmarkTile({ result }: { result: BenchmarkResult }) {
  const meta = BENCHMARK_BY_CODE[result.code as BenchmarkCode];
  const tone = VERDICT_TONE[result.verdict];
  const ring =
    tone === "success"
      ? "ring-emerald-200 bg-emerald-50/60"
      : tone === "warn"
      ? "ring-amber-200 bg-amber-50/60"
      : tone === "danger"
      ? "ring-red-200 bg-red-50/60"
      : "ring-slate-200 bg-slate-50/60";
  return (
    <div className={`rounded-lg ring-1 p-3 ${ring}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
          {result.code.replace(/_/g, " ")}
        </div>
        {VERDICT_ICON[result.verdict]}
      </div>
      <div className="mt-1 text-sm font-bold text-navy-900 leading-tight">{meta.name}</div>
      <div className="text-xs text-slate-600 mt-1">{result.measure}</div>
      <div className="mt-2">
        <GenericBadge tone={tone}>{result.verdict.replace("_", " ")}</GenericBadge>
      </div>
    </div>
  );
}

export function NieerBenchmarkDetail({ card }: { card: Scorecard }) {
  return (
    <div className="space-y-3">
      {card.results.map((r) => {
        const meta = BENCHMARK_BY_CODE[r.code as BenchmarkCode];
        return (
          <div key={r.code} className="card card-body">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {r.code.replace(/_/g, " ")}
                </div>
                <h3 className="text-lg font-bold text-navy-900">{meta.name}</h3>
                <p className="text-sm text-slate-600 mt-0.5">{meta.description}</p>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-2 justify-end">
                  {VERDICT_ICON[r.verdict]}
                  <GenericBadge tone={VERDICT_TONE[r.verdict]}>
                    {r.verdict.replace("_", " ")}
                  </GenericBadge>
                </div>
                <div className="mt-1 text-sm font-semibold text-navy-900">{r.measure}</div>
              </div>
            </div>
            {r.evidence.length > 0 && (
              <div className="mt-3 border-t border-slate-100 pt-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  Evidence
                </div>
                <ul className="text-xs text-slate-700 space-y-0.5">
                  {r.evidence.slice(0, 8).map((e, i) => (
                    <li key={i}>
                      <span className="font-mono text-slate-400 mr-1">{e.kind}:</span>
                      {e.label}
                    </li>
                  ))}
                  {r.evidence.length > 8 && (
                    <li className="text-slate-500">+{r.evidence.length - 8} more</li>
                  )}
                </ul>
              </div>
            )}
            {r.remediation && (
              <div className="mt-3 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-md px-3 py-2">
                <span className="font-semibold text-navy-900">To flip to MET:</span> {r.remediation}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
