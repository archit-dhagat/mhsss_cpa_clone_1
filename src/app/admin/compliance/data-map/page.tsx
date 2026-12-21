import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { RecordList } from "@/components/staff/RecordList";
import {
  CLASSIFICATION_LABEL,
  CLASSIFICATION_TONE,
  LEGAL_BASIS_LABEL,
  MASKING_LABEL,
  type Classification,
  type LegalBasis,
} from "@/lib/compliance/classification";
import { SubPageHeader, plain } from "../_lib/SubPage";
import { IllustrativeBadge } from "@/app/admin/_lib/config";

export const dynamic = "force-dynamic";

const TABLE_LABEL: Record<string, string> = {
  User: "Account",
  Application: "Licence application",
  Facility: "Centre",
  BackgroundCheck: "Police clearance",
  CapsApplication: "Subsidy case",
  CapsChild: "Subsidy child",
  Document: "Document",
  PaymentToken: "Payment reference",
};

const FIELD_LABEL: Record<string, string> = { ueid: "reference", last4: "last 4 digits", addressLine1: "address" };

function fieldLabel(f: string): string {
  return FIELD_LABEL[f] ?? f.replace(/([A-Z])/g, " $1").toLowerCase();
}

function years(days: number | null): string {
  if (!days) return "—";
  const y = Math.round(days / 365);
  return y >= 1 ? `${y} year${y === 1 ? "" : "s"}` : `${days} days`;
}

export default async function DataMapPage() {
  const rows = await prisma.dataClassification.findMany({ orderBy: [{ table: "asc" }, { field: "asc" }] });

  return (
    <div className="space-y-6">
      <SubPageHeader title="Data map" />
      <p className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface px-4 py-3 text-base text-ink-700">
        <IllustrativeBadge /> Reason held and Kept for are placeholder values, to confirm with the CPA.
      </p>
      <RecordList
        titleHeader="Field"
        empty="No fields recorded"
        columns={["Type", "Reason held", "Kept for", "In logs"]}
        rows={rows.map((r) => {
          const cls = r.category as Classification;
          return {
            id: r.id,
            title: `${TABLE_LABEL[r.table] ?? r.table} · ${fieldLabel(r.field)}`,
            subtitle: r.notes ?? undefined,
            cells: [
              <Badge key="c" tone={CLASSIFICATION_TONE[cls] ?? "neutral"}>
                {CLASSIFICATION_LABEL[cls] ?? plain(r.category)}
              </Badge>,
              LEGAL_BASIS_LABEL[r.legalBasis as LegalBasis] ?? plain(r.legalBasis),
              years(r.retentionDays),
              MASKING_LABEL[r.maskingRule ?? "none"] ?? "Not masked",
            ],
          };
        })}
      />
    </div>
  );
}
