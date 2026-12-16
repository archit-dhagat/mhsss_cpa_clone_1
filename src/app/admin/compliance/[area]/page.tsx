import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { InfoTip } from "@/components/ui/InfoTip";
import { RecordList } from "@/components/staff/RecordList";
import {
  FRAMEWORK_LABEL,
  STATUS_LABEL,
  STATUS_TONE,
  isControlArea,
  type ImplementationStatus,
} from "@/lib/compliance/controls";
import { SubPageHeader } from "../_lib/SubPage";

export const dynamic = "force-dynamic";

// URL slug "data-protection" ↔ area code "DATA_PROTECTION".
export default async function ControlAreaPage({ params }: { params: { area: string } }) {
  const code = params.area.toUpperCase().replace(/-/g, "_");
  if (!isControlArea(code)) notFound();
  const controls = await prisma.complianceControl.findMany({
    where: { framework: code },
    orderBy: { controlCode: "asc" },
  });

  return (
    <div className="space-y-6">
      <SubPageHeader title={FRAMEWORK_LABEL[code]} />
      <RecordList
        titleHeader="Control"
        empty="No controls recorded"
        columns={["Status", "Details"]}
        rows={controls.map((c) => {
          const st = c.implementationStatus as ImplementationStatus;
          return {
            id: c.id,
            title: c.title,
            subtitle: c.controlCode,
            cells: [
              <Badge key="s" tone={STATUS_TONE[st] ?? "neutral"} dot>
                {STATUS_LABEL[st] ?? st}
              </Badge>,
              <InfoTip key="i" label={`About: ${c.title}`}>
                <p>{c.description}</p>
                {c.notes && <p className="mt-2">{c.notes}</p>}
              </InfoTip>,
            ],
          };
        })}
      />
    </div>
  );
}
