import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Award, ChevronLeft } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { scoreSiteLive } from "@/lib/nieer-server";
import {
  NieerHeadlineScore,
  NieerBenchmarkGrid,
  NieerBenchmarkDetail,
} from "@/components/NieerScorecard";

export const dynamic = "force-dynamic";

export default async function ApplicantSiteSnapshot({
  params,
}: {
  params: { id: string };
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  const site = await prisma.preKSite.findUnique({
    where: { id: params.id },
    include: { facility: true },
  });
  if (!site) notFound();
  // Authorize — only owner (or admin) sees this scorecard.
  if (site.facility.ownerId !== session.userId && session.role !== "ADMIN") notFound();

  const card = await scoreSiteLive(params.id);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/applicant/nieer" className="text-sm text-navy-700 hover:underline">
          <ChevronLeft className="inline h-3 w-3" /> My NIEER snapshot
        </Link>
        <h1 className="text-3xl font-bold mt-2 flex items-center gap-2">
          <Award className="h-7 w-7 text-accent-500" /> {site.siteName}
        </h1>
        <p className="text-slate-600 mt-1">{site.facility.name}</p>
      </div>

      <NieerHeadlineScore card={card} size="lg" />
      <NieerBenchmarkGrid card={card} />
      <NieerBenchmarkDetail card={card} />
    </div>
  );
}
