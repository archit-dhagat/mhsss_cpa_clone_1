import Link from "next/link";
import { ChevronLeft, Key } from "lucide-react";
import { prisma } from "@/lib/db";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function KeysPage() {
  const items = await prisma.encryptionKey.findMany({ orderBy: { alias: "asc" } });

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/compliance" className="text-sm text-navy-700 hover:underline">
          <ChevronLeft className="inline h-3 w-3" /> Compliance &amp; Security
        </Link>
        <h1 className="text-3xl font-bold mt-2 flex items-center gap-2">
          <Key className="h-7 w-7 text-accent-500" /> Encryption Keys
        </h1>
        <p className="text-slate-600 mt-1">
          KMS-resident key ledger.  Rows store only the KMS ARN / Vault URI — never raw key
          material.  Maps to NIST SC-12/SC-13 and PCI DSS 3.5/3.6.
        </p>
      </div>

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Alias</th>
              <th>Material ref</th>
              <th>Algorithm</th>
              <th>Purpose</th>
              <th>Status</th>
              <th>Rotated</th>
              <th>Next rotation</th>
            </tr>
          </thead>
          <tbody>
            {items.map((k) => (
              <tr key={k.id}>
                <td className="font-mono text-xs">{k.alias}</td>
                <td className="font-mono text-xs text-slate-600 truncate max-w-xs">{k.keyMaterialRef}</td>
                <td className="text-xs">{k.algorithm}</td>
                <td className="text-xs">{k.purpose}</td>
                <td>
                  <GenericBadge tone={k.state === "ACTIVE" ? "success" : k.state === "DESTROYED" ? "danger" : "warn"}>
                    {k.state}
                  </GenericBadge>
                </td>
                <td className="text-xs">{fmtDate(k.rotatedAt)}</td>
                <td className="text-xs">{fmtDate(k.nextRotationAt)}</td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center text-slate-500 py-6">
                  No encryption keys registered — production wires KMS aliases here.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
