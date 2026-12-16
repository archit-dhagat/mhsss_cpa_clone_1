import Link from "next/link";
import { ChevronLeft, AlertTriangle } from "lucide-react";
import { prisma } from "@/lib/db";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

const SEVERITY_TONE = {
  CAT_0: "neutral",
  CAT_1: "danger",
  CAT_2: "danger",
  CAT_3: "warn",
  CAT_4: "warn",
  CAT_5: "info",
  CAT_6: "neutral",
} as const;

export default async function IncidentsPage() {
  const items = await prisma.securityIncident.findMany({ orderBy: { detectedAt: "desc" } });

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/compliance" className="text-sm text-navy-700 hover:underline">
          <ChevronLeft className="inline h-3 w-3" /> Compliance &amp; Security
        </Link>
        <h1 className="text-3xl font-bold mt-2 flex items-center gap-2">
          <AlertTriangle className="h-7 w-7 text-accent-500" /> Security Incidents
        </h1>
        <p className="text-slate-600 mt-1">
          NIST IR-4/IR-6 register.  CAT-1/2 events must be reported to CISA within 1 hour.
        </p>
      </div>

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Case #</th>
              <th>Category</th>
              <th>Severity</th>
              <th>Status</th>
              <th>Detected</th>
              <th>Records exposed</th>
              <th>Cyber team notified</th>
              <th>Regulator notified</th>
            </tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.id}>
                <td className="font-mono text-xs">{i.caseNumber}</td>
                <td className="text-xs">{i.category}</td>
                <td>
                  <GenericBadge tone={SEVERITY_TONE[i.severity as keyof typeof SEVERITY_TONE] ?? "neutral"}>
                    {i.severity}
                  </GenericBadge>
                </td>
                <td className="text-xs">{i.status}</td>
                <td className="text-xs">{fmtDateTime(i.detectedAt)}</td>
                <td className="text-xs">{i.affectedRecordsCount ?? "—"}</td>
                <td>{i.reportedToCisa ? "✓" : "—"}</td>
                <td>{i.reportedToState ? "✓" : "—"}</td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center text-slate-500 py-6">
                  No security incidents on file.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
