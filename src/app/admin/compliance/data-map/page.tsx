import Link from "next/link";
import { ChevronLeft, Database } from "lucide-react";
import { prisma } from "@/lib/db";
import { GenericBadge } from "@/components/StatusBadge";
import { CLASSIFICATION_TONE, type Classification } from "@/lib/compliance/classification";

export const dynamic = "force-dynamic";

export default async function DataMapPage() {
  const rows = await prisma.dataClassification.findMany({
    orderBy: [{ table: "asc" }, { field: "asc" }],
  });

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/compliance" className="text-sm text-navy-700 hover:underline">
          <ChevronLeft className="inline h-3 w-3" /> Compliance &amp; Security
        </Link>
        <h1 className="text-3xl font-bold mt-2 flex items-center gap-2">
          <Database className="h-7 w-7 text-accent-500" /> Data Classification Map
        </h1>
        <p className="text-slate-600 mt-1">
          The data inventory an auditor demands on Day 1.  Every field that touches PII / PCI / PHI
          / FTI / CJI must appear here with its legal basis, retention, and encryption mode.
        </p>
      </div>

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Table</th>
              <th>Field</th>
              <th>Class</th>
              <th>Legal basis</th>
              <th>Retention</th>
              <th>Encryption</th>
              <th>Masking rule</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="font-mono text-xs">{r.table}</td>
                <td className="font-mono text-xs">{r.field}</td>
                <td>
                  <GenericBadge tone={CLASSIFICATION_TONE[r.category as Classification] ?? "neutral"}>
                    {r.category}
                  </GenericBadge>
                </td>
                <td className="text-xs">{r.legalBasis}</td>
                <td className="text-xs">{r.retentionDays ? `${r.retentionDays}d` : "—"}</td>
                <td className="text-xs">{r.encryptionMode}</td>
                <td className="text-xs">{r.maskingRule ?? "none"}</td>
                <td className="text-xs text-slate-600">{r.notes ?? "—"}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center text-slate-500 py-6">
                  Data map empty — run the seed script to populate.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
