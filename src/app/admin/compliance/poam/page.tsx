import Link from "next/link";
import { ChevronLeft, ListTree } from "lucide-react";
import { prisma } from "@/lib/db";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtDate } from "@/lib/format";

export const dynamic = "force-dynamic";

const SEVERITY_TONE = {
  CRITICAL: "danger",
  HIGH: "warn",
  MODERATE: "info",
  LOW: "neutral",
} as const;

const STATUS_TONE = {
  OPEN: "warn",
  IN_PROGRESS: "info",
  DELAYED: "danger",
  RISK_ACCEPTED: "neutral",
  CLOSED: "success",
} as const;

export default async function PoamPage() {
  const items = await prisma.poam.findMany({ orderBy: [{ status: "asc" }, { targetCloseAt: "asc" }] });

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/compliance" className="text-sm text-navy-700 hover:underline">
          <ChevronLeft className="inline h-3 w-3" /> Compliance &amp; Security
        </Link>
        <h1 className="text-3xl font-bold mt-2 flex items-center gap-2">
          <ListTree className="h-7 w-7 text-accent-500" /> POA&amp;M
        </h1>
        <p className="text-slate-600 mt-1">
          Plan of Action &amp; Milestones — FedRAMP continuous-monitoring requirement.  Each row is
          one open weakness, its severity, owner, and target closure date.
        </p>
      </div>

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>POA&amp;M #</th>
              <th>Title</th>
              <th>Control</th>
              <th>Severity</th>
              <th>Status</th>
              <th>Owner</th>
              <th>Identified</th>
              <th>Target close</th>
            </tr>
          </thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id}>
                <td className="font-mono text-xs">{p.poamNumber}</td>
                <td>
                  <div className="font-medium text-navy-900">{p.title}</div>
                  <div className="text-xs text-slate-600 mt-0.5">{p.weaknessDescription}</div>
                </td>
                <td className="font-mono text-xs">{p.controlCode ?? "—"}</td>
                <td>
                  <GenericBadge tone={SEVERITY_TONE[p.severity as keyof typeof SEVERITY_TONE] ?? "neutral"}>
                    {p.severity}
                  </GenericBadge>
                </td>
                <td>
                  <GenericBadge tone={STATUS_TONE[p.status as keyof typeof STATUS_TONE] ?? "neutral"}>
                    {p.status}
                  </GenericBadge>
                </td>
                <td className="text-xs">{p.pointOfContact ?? "—"}</td>
                <td className="text-xs">{fmtDate(p.identifiedAt)}</td>
                <td className="text-xs">{fmtDate(p.targetCloseAt)}</td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center text-slate-500 py-6">
                  No POA&amp;M items on file.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
