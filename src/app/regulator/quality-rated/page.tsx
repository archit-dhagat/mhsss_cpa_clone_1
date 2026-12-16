import Link from "next/link";
import { ChevronRight, Sparkles, Star } from "lucide-react";
import { prisma } from "@/lib/db";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtDate } from "@/lib/format";

export default async function QualityRatedList() {
  const portfolios = await prisma.qualityPortfolio.findMany({
    orderBy: { ratedAt: "desc" },
    include: { facility: true },
  });

  const rated = portfolios.filter((p) => p.status === "RATED");
  const inProgress = portfolios.filter((p) => p.status !== "RATED");

  const distribution: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
  for (const p of rated) {
    distribution[p.starLevel ?? 0] = (distribution[p.starLevel ?? 0] ?? 0) + 1;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Sparkles className="h-7 w-7 text-accent-500" /> Quality Rated
        </h1>
        <p className="text-slate-600 mt-1">
          {rated.length} rated facilities · {inProgress.length} in process.
        </p>
      </div>

      {/* Star distribution */}
      <div className="grid grid-cols-4 gap-3">
        {[3, 2, 1, 0].map((star) => (
          <div key={star} className="card card-body">
            <div className="flex items-center gap-1 text-accent-500">
              {Array.from({ length: star }).map((_, i) => (
                <Star key={i} className="h-4 w-4 fill-current" />
              ))}
              {star === 0 && <span className="text-xs text-slate-500">No rating</span>}
            </div>
            <div className="text-2xl font-bold text-navy-900 mt-1">{distribution[star] ?? 0}</div>
            <div className="text-xs text-slate-500">{star}-star facilities</div>
          </div>
        ))}
      </div>

      <section>
        <h2 className="text-lg font-bold mb-3">Rated facilities</h2>
        <div className="card overflow-hidden">
          <table className="table">
            <thead>
              <tr>
                <th>Facility</th>
                <th>Rating</th>
                <th>Total score</th>
                <th>ERS tool / score</th>
                <th>Rated</th>
                <th>Expires</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rated.length === 0 ? (
                <tr><td colSpan={7} className="text-center text-slate-500 py-8 italic">No rated facilities yet.</td></tr>
              ) : (
                rated.map((p) => (
                  <tr key={p.id}>
                    <td className="font-medium text-navy-900">{p.facility.name}</td>
                    <td>
                      <div className="inline-flex items-center gap-0.5 text-accent-500">
                        {Array.from({ length: p.starLevel ?? 0 }).map((_, i) => (
                          <Star key={i} className="h-4 w-4 fill-current" />
                        ))}
                      </div>
                    </td>
                    <td className="font-bold">{p.totalScore} / 45</td>
                    <td className="text-xs text-slate-600">
                      {p.ersTool} · {p.ersAvgScore?.toFixed(1)}
                    </td>
                    <td className="text-slate-500">{fmtDate(p.ratedAt)}</td>
                    <td className="text-slate-500">{fmtDate(p.expiresAt)}</td>
                    <td className="text-right">
                      <Link href={`/regulator/quality-rated/${p.id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-navy-900 hover:underline">
                        Open <ChevronRight className="h-4 w-4" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {inProgress.length > 0 && (
        <section>
          <h2 className="text-lg font-bold mb-3">In process</h2>
          <div className="card overflow-hidden">
            <table className="table">
              <thead>
                <tr>
                  <th>Facility</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {inProgress.map((p) => (
                  <tr key={p.id}>
                    <td>{p.facility.name}</td>
                    <td>
                      <GenericBadge tone="info">
                        {p.status.replace(/_/g, " ").toLowerCase()}
                      </GenericBadge>
                    </td>
                    <td className="text-slate-500">{fmtDate(p.submittedAt)}</td>
                    <td className="text-right">
                      <Link href={`/regulator/quality-rated/${p.id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-navy-900 hover:underline">
                        Open <ChevronRight className="h-4 w-4" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
