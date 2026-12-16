import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/db";
import { searchLicensedCentres, regionsWithCentreCounts } from "@/lib/search";
import { getSubsidyTerms } from "@/lib/subsidy-server";
import { canApply } from "@/lib/subsidy";
import { SubsidyApplyWizard } from "./SubsidyApplyWizard";

export default async function SubsidyApplyPage() {
  const session = (await getSession())!;
  if (session.role !== "PARENT") redirect("/parent");

  const existing = await prisma.capsApplication.findMany({
    where: { applicantId: session.userId },
    select: { status: true, periodEnd: true },
  });
  if (!canApply(existing)) redirect("/parent/subsidy");

  const [centres, regions, terms] = await Promise.all([
    searchLicensedCentres({ take: 500 }),
    regionsWithCentreCounts(),
    getSubsidyTerms(),
  ]);

  return (
    <SubsidyApplyWizard
      parentName={session.name}
      perChild={terms.perChild}
      months={terms.months}
      regions={regions.map((r) => ({ id: r.id, number: r.number, name: r.name, centres: r.centres }))}
      centres={centres.map((c) => ({
        id: c.id,
        name: c.name,
        type: c.licenceTypeLabel,
        town: c.city,
        regionId: c.regionId,
        regionNumber: c.regionNumber,
        licenceNumber: c.licence?.number ?? null,
      }))}
    />
  );
}
