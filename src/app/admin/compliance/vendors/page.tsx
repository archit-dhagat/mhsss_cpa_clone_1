import Link from "next/link";
import { ChevronLeft, Briefcase } from "lucide-react";
import { prisma } from "@/lib/db";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtDate } from "@/lib/format";

export const dynamic = "force-dynamic";

const RISK_TONE = { LOW: "success", MODERATE: "warn", HIGH: "danger" } as const;

export default async function VendorsPage() {
  const items = await prisma.vendorAssessment.findMany({ orderBy: { vendorName: "asc" } });

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/compliance" className="text-sm text-navy-700 hover:underline">
          <ChevronLeft className="inline h-3 w-3" /> Compliance &amp; Security
        </Link>
        <h1 className="text-3xl font-bold mt-2 flex items-center gap-2">
          <Briefcase className="h-7 w-7 text-accent-500" /> Vendor &amp; Sub-processor Register
        </h1>
        <p className="text-slate-600 mt-1">
          SOC 2 CC9.2 / FedRAMP SA-9 / PCI DSS 12.8.  Every third party that processes regulated
          data needs a current attestation on file.
        </p>
      </div>

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Vendor</th>
              <th>Service</th>
              <th>Data shared</th>
              <th>Attestation</th>
              <th>Expires</th>
              <th>BAA</th>
              <th>DPA</th>
              <th>Risk</th>
            </tr>
          </thead>
          <tbody>
            {items.map((v) => (
              <tr key={v.id}>
                <td className="font-medium text-navy-900">{v.vendorName}</td>
                <td className="text-xs">{v.service}</td>
                <td className="text-xs">
                  {v.dataSharedCategories.split(",").filter(Boolean).map((c, i) => (
                    <GenericBadge key={i} tone="warn">{c}</GenericBadge>
                  ))}
                </td>
                <td className="text-xs">
                  <div>{v.attestationType ?? "—"}</div>
                  <div className="text-slate-500">{fmtDate(v.attestationOn)}</div>
                </td>
                <td className="text-xs">{fmtDate(v.attestationExpiresOn)}</td>
                <td>{v.baaSigned ? "✓" : "—"}</td>
                <td>{v.dpaSigned ? "✓" : "—"}</td>
                <td>
                  <GenericBadge tone={RISK_TONE[v.riskRating as keyof typeof RISK_TONE] ?? "neutral"}>
                    {v.riskRating}
                  </GenericBadge>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center text-slate-500 py-6">
                  No vendors registered.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
