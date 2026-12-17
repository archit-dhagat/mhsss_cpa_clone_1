import { pageSession } from "@/app/regulator/_lib/session";
import { prisma } from "@/lib/db";
import { facilityScope } from "@/lib/scope";
import { findRegion, licenceTypeLabel } from "@/lib/guyana";
import { Badge } from "@/components/ui/badge";
import { LicenceBadge } from "@/components/staff/LicenceBadge";
import { RecordList } from "@/components/staff/RecordList";
import { OPEN_RESTRICTING_ENFORCEMENT_WHERE } from "@/lib/licence-status";

export const dynamic = "force-dynamic";

const FACILITY_STATUS: Record<string, { label: string; tone: "success" | "warn" | "neutral" | "danger" }> = {
  ACTIVE: { label: "Open", tone: "success" },
  PENDING: { label: "Pending", tone: "warn" },
  SUSPENDED: { label: "Suspended", tone: "danger" },
  CLOSED: { label: "Closed", tone: "neutral" },
};

export default async function CentresPage() {
  const session = await pageSession();
  const centres = await prisma.facility.findMany({
    where: facilityScope(session),
    orderBy: { name: "asc" },
    include: {
      licenses: { orderBy: { issuedAt: "desc" }, take: 1 },
      adverseActions: { where: OPEN_RESTRICTING_ENFORCEMENT_WHERE, select: { actionType: true, status: true, resolvedAt: true } },
    },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Centres</h1>
      <RecordList
        empty="No centres"
        columns={["Village or town", "Places", "Centre", "Licence"]}
        rows={centres.map((f) => {
          const st = FACILITY_STATUS[f.status] ?? { label: f.status, tone: "neutral" as const };
          const lic = f.licenses[0];
          return {
            id: f.id,
            href: lic ? `/regulator/applications/${lic.applicationId}` : undefined,
            title: f.name,
            subtitle: `${licenceTypeLabel(f.licenseType)} · Region ${findRegion(f.regionId)?.number ?? "—"}`,
            cells: [
              f.city,
              String(f.capacity),
              <Badge key="s" tone={st.tone} dot>{st.label}</Badge>,
              lic ? (
                <span key="l" className="flex flex-col gap-1">
                  <span className="tabular whitespace-nowrap">{lic.licenseNumber}</span>
                  <LicenceBadge licence={lic} enforcement={f.adverseActions} />
                </span>
              ) : (
                "—"
              ),
            ],
          };
        })}
      />
    </div>
  );
}
