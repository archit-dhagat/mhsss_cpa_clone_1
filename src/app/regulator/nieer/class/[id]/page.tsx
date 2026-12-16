import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, GraduationCap } from "lucide-react";
import { prisma } from "@/lib/db";
import { scoreClassLive } from "@/lib/nieer-server";
import {
  NieerHeadlineScore,
  NieerBenchmarkDetail,
} from "@/components/NieerScorecard";

export const dynamic = "force-dynamic";

export default async function ClassNieerPage({ params }: { params: { id: string } }) {
  const cls = await prisma.preKClass.findUnique({
    where: { id: params.id },
    include: {
      site: { include: { facility: true } },
      assignments: { include: { staff: { include: { credentials: true } } } },
      ratioSnapshots: { orderBy: { date: "desc" }, take: 5 },
      observations: { orderBy: { observedOn: "desc" }, take: 5 },
      screenings: { orderBy: { performedOn: "desc" }, take: 10 },
    },
  });
  if (!cls) notFound();

  const card = await scoreClassLive(params.id);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/regulator/nieer/site/${cls.siteId}`}
          className="text-sm text-navy-700 hover:underline"
        >
          <ChevronLeft className="inline h-3 w-3" /> {cls.site.siteName}
        </Link>
        <h1 className="text-3xl font-bold mt-2 flex items-center gap-2">
          <GraduationCap className="h-7 w-7 text-accent-500" /> {cls.className}
        </h1>
        <p className="text-slate-600 mt-1">
          {cls.enrollment}/{cls.capacity} children · {cls.scheduleNote ?? "schedule TBD"}
        </p>
      </div>

      <NieerHeadlineScore card={card} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <div className="card card-body">
          <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
            Staff assigned
          </div>
          <ul className="mt-2 space-y-1 text-sm">
            {cls.assignments
              .filter((a) => !a.endedOn)
              .map((a) => (
                <li key={a.id} className="flex justify-between">
                  <span>
                    {a.staff.firstName} {a.staff.lastName}
                  </span>
                  <span className="text-xs text-slate-500">
                    {a.role} · {a.staff.credentials.map((c) => c.type).join(", ") || "no creds"}
                  </span>
                </li>
              ))}
            {cls.assignments.filter((a) => !a.endedOn).length === 0 && (
              <li className="text-slate-500">No staff assigned</li>
            )}
          </ul>
        </div>
        <div className="card card-body">
          <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
            Recent observations
          </div>
          <ul className="mt-2 space-y-1 text-sm">
            {cls.observations.map((o) => (
              <li key={o.id} className="flex justify-between">
                <span>{o.tool}</span>
                <span className={o.overallScore < 5 ? "text-amber-700 font-semibold" : ""}>
                  {o.overallScore.toFixed(1)}
                </span>
              </li>
            ))}
            {cls.observations.length === 0 && (
              <li className="text-slate-500">No observations on file</li>
            )}
          </ul>
        </div>
        <div className="card card-body">
          <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
            Recent screenings
          </div>
          <ul className="mt-2 space-y-1 text-sm">
            {cls.screenings.slice(0, 6).map((s) => (
              <li key={s.id} className="flex justify-between">
                <span>
                  {s.childFirstName} {s.childLastName[0]}. · {s.type}
                </span>
                <span className={s.result === "REFER" ? "text-amber-700 font-semibold" : ""}>
                  {s.result}
                </span>
              </li>
            ))}
            {cls.screenings.length === 0 && (
              <li className="text-slate-500">No screenings on file</li>
            )}
          </ul>
        </div>
      </div>

      <section>
        <h2 className="text-lg font-bold mb-3">Benchmark detail</h2>
        <NieerBenchmarkDetail card={card} />
      </section>
    </div>
  );
}
