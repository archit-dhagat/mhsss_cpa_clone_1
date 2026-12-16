import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { RecordList } from "@/components/staff/RecordList";
import { fmtDate } from "@/lib/format";
import { CLASSIFICATION_LABEL, type Classification } from "@/lib/compliance/classification";
import { SubPageHeader, plain } from "../_lib/SubPage";

export const dynamic = "force-dynamic";

const RISK: Record<string, { label: string; tone: "success" | "warn" | "danger" }> = {
  LOW: { label: "Low", tone: "success" },
  MODERATE: { label: "Medium", tone: "warn" },
  HIGH: { label: "High", tone: "danger" },
};

export default async function SuppliersPage() {
  const items = await prisma.vendorAssessment.findMany({ orderBy: { vendorName: "asc" } });

  return (
    <div className="space-y-6">
      <SubPageHeader title="Suppliers" />
      <RecordList
        titleHeader="Supplier"
        empty="No suppliers recorded"
        columns={["Data shared", "Agreement", "Review due", "Risk"]}
        rows={items.map((v) => {
          const risk = RISK[v.riskRating];
          const data = v.dataSharedCategories
            .split(",")
            .filter(Boolean)
            .map((c) => CLASSIFICATION_LABEL[c.trim() as Classification] ?? plain(c.trim()))
            .join(", ");
          return {
            id: v.id,
            title: v.vendorName,
            subtitle: v.service,
            cells: [
              data || "—",
              v.dpaSigned ? "Signed" : "Not yet",
              fmtDate(v.attestationExpiresOn),
              <Badge key="r" tone={risk?.tone ?? "neutral"}>{risk?.label ?? plain(v.riskRating)}</Badge>,
            ],
          };
        })}
      />
    </div>
  );
}
