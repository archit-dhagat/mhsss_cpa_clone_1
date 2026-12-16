import Link from "next/link";
import { ChevronLeft, ScrollText, CheckCircle2, XCircle } from "lucide-react";
import { prisma } from "@/lib/db";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtDateTime } from "@/lib/format";
import { verifyAuditChain } from "@/lib/compliance/audit";

export const dynamic = "force-dynamic";

const TONE: Record<string, "success" | "warn" | "danger" | "neutral"> = {
  SUCCESS: "success",
  DENIED: "warn",
  ERROR: "danger",
};

export default async function AuditLogPage() {
  const rows = await prisma.auditLog.findMany({
    orderBy: { occurredAt: "desc" },
    take: 200,
  });
  const chain = await verifyAuditChain();

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/compliance" className="text-sm text-navy-700 hover:underline">
          <ChevronLeft className="inline h-3 w-3" /> Compliance &amp; Security
        </Link>
        <h1 className="text-3xl font-bold mt-2 flex items-center gap-2">
          <ScrollText className="h-7 w-7 text-accent-500" /> Audit Log
        </h1>
        <p className="text-slate-600 mt-1">
          Hash-chained, append-only ledger of every privileged action.  Production sinks to
          immutable storage (S3 Object Lock / Azure Blob WORM).
        </p>
      </div>

      <div className="card card-body flex items-center justify-between">
        <div>
          <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
            Hash-chain integrity (NIST AU-9)
          </div>
          <div className="flex items-center gap-2 mt-1">
            {chain.ok ? (
              <>
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                <span className="font-semibold text-emerald-700">Verified — {chain.checked} rows</span>
              </>
            ) : (
              <>
                <XCircle className="h-5 w-5 text-red-600" />
                <span className="font-semibold text-red-700">Chain broken at {chain.brokenAtId}</span>
              </>
            )}
          </div>
        </div>
        <div className="text-xs text-slate-500">
          Showing the most recent {Math.min(rows.length, 200)} of total events.
        </div>
      </div>

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>When</th>
              <th>Actor</th>
              <th>Action</th>
              <th>Resource</th>
              <th>Class</th>
              <th>Outcome</th>
              <th>Frameworks</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="text-xs whitespace-nowrap">{fmtDateTime(r.occurredAt)}</td>
                <td className="text-xs">
                  <div className="text-navy-900 font-medium">{r.actorEmail ?? "—"}</div>
                  <div className="text-slate-500">{r.actorRole ?? ""}</div>
                </td>
                <td className="font-mono text-xs">{r.action}</td>
                <td className="text-xs">
                  <div>{r.resourceType}</div>
                  {r.resourceId && (
                    <div className="text-slate-500 font-mono">{r.resourceId.slice(-8)}</div>
                  )}
                </td>
                <td>
                  <GenericBadge tone={r.classification === "PCI" || r.classification === "PHI" || r.classification === "CJI" || r.classification === "FTI" ? "danger" : r.classification === "PII" || r.classification === "CONFIDENTIAL" ? "warn" : "info"}>
                    {r.classification}
                  </GenericBadge>
                </td>
                <td>
                  <GenericBadge tone={TONE[r.outcome] ?? "neutral"}>{r.outcome}</GenericBadge>
                </td>
                <td className="text-xs text-slate-600 font-mono">{r.frameworks}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center text-slate-500 py-6">
                  No audit events yet — sign in or take a licensing action to populate.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
