import Link from "next/link";
import { Award, ChevronRight, Building2 } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { scoreSiteLive } from "@/lib/nieer-server";
import { redirect } from "next/navigation";
import {
  NieerHeadlineScore,
  NieerBenchmarkGrid,
  NieerBenchmarkDetail,
} from "@/components/NieerScorecard";

export const dynamic = "force-dynamic";

export default async function ApplicantNieerSnapshot() {
  const session = await getSession();
  if (!session) redirect("/login");

  // The applicant sees NIEER scorecards for any Pre-K site at any facility they own.
  const facilities = await prisma.facility.findMany({
    where: { ownerId: session.userId },
    include: { preKSites: true },
  });

  const sites = facilities.flatMap((f) => f.preKSites);

  if (sites.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Award className="h-7 w-7 text-accent-500" /> My NIEER snapshot
        </h1>
        <div className="card card-body">
          <p className="text-slate-600">
            You don&apos;t yet operate a Pre-K site under CCS. Once your facility is approved for
            Pre-K, this page shows the same NIEER scorecard the state regulator sees — plus the
            cheapest next benchmark to earn.
          </p>
        </div>
      </div>
    );
  }

  // Score the first site eagerly for the headline; list the rest with links.
  const primary = sites[0];
  const card = await scoreSiteLive(primary.id);
  const nextWin = card.results
    .filter((r) => r.verdict === "PARTIAL" || r.verdict === "NOT_MET")
    .sort((a, b) => (a.verdict === "PARTIAL" ? -1 : 1))[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Award className="h-7 w-7 text-accent-500" /> My NIEER snapshot
        </h1>
        <p className="text-slate-600 mt-1">
          The exact same scorecard the state uses to project its annual NIEER ranking — for your
          site, live, every time you log a credential, screening, observation, or PD record.
        </p>
      </div>

      <NieerHeadlineScore card={card} size="lg" />

      {nextWin && (
        <div className="card card-body bg-amber-50/60 border-amber-200">
          <div className="text-xs uppercase tracking-wider font-semibold text-amber-700">
            Next benchmark to earn
          </div>
          <h2 className="text-lg font-bold text-navy-900 mt-1">
            {nextWin.code.replace(/_/g, " ")} — {nextWin.measure}
          </h2>
          {nextWin.remediation && (
            <p className="text-sm text-slate-700 mt-1">{nextWin.remediation}</p>
          )}
        </div>
      )}

      <NieerBenchmarkGrid card={card} />

      {sites.length > 1 && (
        <section>
          <h2 className="text-lg font-bold mb-3">My other sites</h2>
          <div className="card overflow-hidden">
            <table className="table">
              <thead>
                <tr>
                  <th>Site</th>
                  <th>Facility</th>
                  <th className="text-right">Open</th>
                </tr>
              </thead>
              <tbody>
                {sites.slice(1).map((s) => {
                  const facility = facilities.find((f) => f.id === s.facilityId);
                  return (
                    <tr key={s.id}>
                      <td className="font-medium text-navy-900">{s.siteName}</td>
                      <td>
                        <Building2 className="inline h-3 w-3 text-slate-400 mr-1" />
                        {facility?.name}
                      </td>
                      <td className="text-right">
                        <Link
                          href={`/applicant/nieer/${s.id}`}
                          className="text-navy-700 hover:underline"
                        >
                          Open <ChevronRight className="inline h-3 w-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section>
        <h2 className="text-lg font-bold mb-3">Benchmark detail</h2>
        <NieerBenchmarkDetail card={card} />
      </section>
    </div>
  );
}
