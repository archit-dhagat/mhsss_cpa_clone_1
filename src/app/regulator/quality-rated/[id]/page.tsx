import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, Star } from "lucide-react";
import { prisma } from "@/lib/db";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtDate } from "@/lib/format";

export default async function QualityRatedDetail({ params }: { params: { id: string } }) {
  const p = await prisma.qualityPortfolio.findUnique({
    where: { id: params.id },
    include: { facility: true },
  });
  if (!p) notFound();

  const standards: Array<[string, number | null, string]> = [
    ["1. Director & Teacher Qualifications", p.s1QualScore, "GaPDS-verified credentials, training hours, professional development plans"],
    ["2. Child Health, Nutrition, Physical Activity", p.s2HealthScore, "Health screenings, nutrition standards, daily physical activity"],
    ["3. Family Engagement", p.s3FamilyScore, "Communication, involvement opportunities, resources for families"],
    ["4. Intentional Teaching Practices", p.s4TeachScore, "Curriculum alignment, lesson planning, GELDS-aligned assessment"],
    ["5. Teacher : Student Ratios", p.s5RatiosScore, "Documented ratios; group-size management"],
  ];

  return (
    <div className="space-y-6">
      <Link href="/regulator/quality-rated" className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-navy-900">
        <ChevronLeft className="h-4 w-4" /> Back to Quality Rated
      </Link>

      <div className="card">
        <div className="card-body">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">Quality Rated portfolio</div>
              <h1 className="text-2xl font-bold flex items-center gap-3">
                {p.facility.name}
                <GenericBadge tone={p.status === "RATED" ? "success" : "info"}>
                  {p.status.replace(/_/g, " ").toLowerCase()}
                </GenericBadge>
              </h1>
              <div className="text-sm text-slate-600 mt-1">
                {p.facility.licenseType === "CCLC" ? "Child Care Learning Center" : "Family Child Care Learning Home"} ·{" "}
                {p.facility.city}, {p.facility.state}
              </div>
            </div>
            {p.starLevel != null && (
              <div className="text-right">
                <div className="inline-flex items-center gap-0.5 text-accent-500">
                  {Array.from({ length: p.starLevel }).map((_, i) => (
                    <Star key={i} className="h-7 w-7 fill-current" />
                  ))}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  Total score: <strong className="text-navy-900">{p.totalScore} / 45</strong>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-6">
          {/* Portfolio standards */}
          <div className="card">
            <div className="card-header">
              <h3 className="font-bold">Portfolio scoring</h3>
              <div className="text-xs text-slate-500 mt-0.5">5 standards · 9 points each · 45 total</div>
            </div>
            <div className="card-body">
              <ul className="space-y-3">
                {standards.map(([label, score, body]) => (
                  <li key={label} className="border border-slate-200 rounded-md p-3">
                    <div className="flex items-center justify-between">
                      <div className="font-semibold text-navy-900">{label}</div>
                      <div className="font-mono text-sm">
                        {score ?? "—"} <span className="text-slate-500">/ 9</span>
                      </div>
                    </div>
                    <div className="text-xs text-slate-600 mt-1">{body}</div>
                    {score != null && (
                      <div className="mt-2 h-2 rounded bg-slate-100 overflow-hidden">
                        <div
                          className="h-full bg-emerald-500"
                          style={{ width: `${(score / 9) * 100}%` }}
                        />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* ERS observation */}
          <div className="card">
            <div className="card-header">
              <h3 className="font-bold">ERS observation</h3>
              <div className="text-xs text-slate-500 mt-0.5">Process quality — unannounced classroom observation</div>
            </div>
            <div className="card-body grid grid-cols-2 gap-4 text-sm">
              <Pair label="Tool" v={p.ersTool ?? "—"} />
              <Pair
                label="Average score"
                v={p.ersAvgScore != null ? `${p.ersAvgScore.toFixed(1)} / 7` : "—"}
                highlight={p.ersAvgScore != null && p.ersAvgScore >= 5 ? "ok" : undefined}
              />
              <Pair label="Observed" v={fmtDate(p.ersObservedAt)} />
              <Pair label="Sampling" v="1/3 classroom mix · 2.5+ hr each" />
            </div>
          </div>
        </div>

        <aside className="space-y-6">
          <div className="card">
            <div className="card-header"><h3 className="font-bold">Lifecycle</h3></div>
            <div className="card-body space-y-2 text-sm">
              <Pair label="Submitted" v={fmtDate(p.submittedAt)} />
              <Pair label="Rated" v={fmtDate(p.ratedAt)} />
              <Pair label="Expires" v={fmtDate(p.expiresAt)} />
            </div>
          </div>

          <div className="card">
            <div className="card-header"><h3 className="font-bold">Tier reimbursement</h3></div>
            <div className="card-body text-sm">
              <p className="text-slate-700 mb-2">The family subsidy pays this provider above the base rate:</p>
              <ul className="space-y-1">
                <li className={p.starLevel === 1 ? "font-bold text-emerald-700" : "text-slate-500"}>
                  ★ 1-star · +12% over base
                </li>
                <li className={p.starLevel === 2 ? "font-bold text-emerald-700" : "text-slate-500"}>
                  ★★ 2-star · +25% over base
                </li>
                <li className={p.starLevel === 3 ? "font-bold text-emerald-700" : "text-slate-500"}>
                  ★★★ 3-star · +42% over base
                </li>
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Pair({
  label,
  v,
  highlight,
}: {
  label: string;
  v: string;
  highlight?: "ok";
}) {
  return (
    <div className="border-b border-slate-100 pb-2 last:border-0">
      <dt className="text-xs uppercase tracking-wider text-slate-500 font-semibold">{label}</dt>
      <dd className={`mt-0.5 ${highlight === "ok" ? "text-emerald-700 font-semibold" : "text-slate-800"}`}>{v}</dd>
    </div>
  );
}
