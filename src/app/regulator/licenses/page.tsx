import { pageSession } from "@/app/regulator/_lib/session";
import { prisma } from "@/lib/db";
import { licenceScope } from "@/lib/scope";
import { findRegion, licenceTypeLabel } from "@/lib/guyana";
import { fmtDate, fmtMoney } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { LicenceBadge } from "@/components/staff/LicenceBadge";
import { RecordList } from "@/components/staff/RecordList";
import { OPEN_RESTRICTING_ENFORCEMENT_WHERE } from "@/lib/licence-status";

export const dynamic = "force-dynamic";

export default async function LicencesPage() {
  const session = await pageSession();
  const licences = await prisma.license.findMany({
    where: licenceScope(session),
    orderBy: { issuedAt: "desc" },
    include: {
      facility: {
        select: {
          name: true,
          regionId: true,
          city: true,
          adverseActions: { where: OPEN_RESTRICTING_ENFORCEMENT_WHERE, select: { actionType: true, status: true, resolvedAt: true } },
        },
      },
    },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">Licences</h1>
      <RecordList
        empty="No licences issued"
        columns={["Licence number", "Status", "Expires", "Fee"]}
        rows={licences.map((l) => ({
          id: l.id,
          href: `/regulator/applications/${l.applicationId}`,
          title: l.facility.name,
          subtitle: `${licenceTypeLabel(l.licenseType)} · Region ${findRegion(l.facility.regionId)?.number ?? "—"}`,
          cells: [
            <span key="n" className="tabular whitespace-nowrap">{l.licenseNumber}</span>,
            <LicenceBadge key="s" licence={l} enforcement={l.facility.adverseActions} />,
            // A revoked licence has no expiry to watch and no fee falling due.
            <span key="e" className="whitespace-nowrap">{l.status === "REVOKED" ? "—" : fmtDate(l.expiresAt)}</span>,
            l.status === "REVOKED" && !l.feePaidAt ? (
              <span key="f" className="text-muted">Not due</span>
            ) : (
              <span key="f" className="inline-flex flex-wrap items-center gap-2">
                {fmtMoney(l.feeAmount)}
                <Badge tone={l.feePaidAt ? "success" : "warn"} size="sm">
                  {l.feePaidAt ? "Paid" : "Unpaid"}
                </Badge>
              </span>
            ),
          ],
        }))}
      />
    </div>
  );
}
