import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Building2, GraduationCap } from "lucide-react";
import { prisma } from "@/lib/db";
import { scoreSiteLive } from "@/lib/nieer-server";
import {
  NieerHeadlineScore,
  NieerBenchmarkGrid,
  NieerBenchmarkDetail,
} from "@/components/NieerScorecard";

export const dynamic = "force-dynamic";

export default async function SiteNieerPage({ params }: { params: { id: string } }) {
  const site = await prisma.preKSite.findUnique({
    where: { id: params.id },
    include: { facility: true, classes: true },
  });
  if (!site) notFound();

  const card = await scoreSiteLive(params.id);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/regulator/nieer" className="text-sm text-navy-700 hover:underline">
          <ChevronLeft className="inline h-3 w-3" /> NIEER Readiness
        </Link>
        <h1 className="text-3xl font-bold mt-2 flex items-center gap-2">
          <GraduationCap className="h-7 w-7 text-accent-500" /> {site.siteName}
        </h1>
        <p className="text-slate-600 mt-1 flex items-center gap-1">
          <Building2 className="h-4 w-4 text-slate-400" /> {site.facility.name} ·{" "}
          {site.classes.length} class{site.classes.length === 1 ? "" : "es"}
        </p>
      </div>

      <NieerHeadlineScore card={card} size="lg" />

      <NieerBenchmarkGrid card={card} />

      <section>
        <h2 className="text-lg font-bold mb-3">Classes</h2>
        <div className="card overflow-hidden">
          <table className="table">
            <thead>
              <tr>
                <th>Class</th>
                <th>Enrollment</th>
                <th>Lead</th>
                <th>Assistant</th>
                <th className="text-right">Scorecard</th>
              </tr>
            </thead>
            <tbody>
              {site.classes.map((c) => (
                <tr key={c.id}>
                  <td className="font-medium text-navy-900">{c.className}</td>
                  <td>
                    <span className={c.enrollment > 20 ? "text-amber-700 font-semibold" : ""}>
                      {c.enrollment}/{c.capacity}
                    </span>
                  </td>
                  <td>{c.leadTeacher}</td>
                  <td>{c.assistantTeacher ?? "—"}</td>
                  <td className="text-right">
                    <Link
                      href={`/regulator/nieer/class/${c.id}`}
                      className="text-navy-700 hover:underline"
                    >
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-bold mb-3">Benchmark detail</h2>
        <NieerBenchmarkDetail card={card} />
      </section>
    </div>
  );
}
