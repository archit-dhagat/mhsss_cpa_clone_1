import Link from "next/link";
import { ChevronLeft, FileText } from "lucide-react";
import { prisma } from "@/lib/db";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtDate } from "@/lib/format";

export const dynamic = "force-dynamic";

const STATUS_TONE = {
  DRAFT: "neutral",
  REVIEW: "warn",
  APPROVED: "info",
  DEPLOYED: "success",
  ROLLED_BACK: "danger",
  CLOSED: "neutral",
} as const;

export default async function ChangeRequestsPage() {
  const items = await prisma.changeRequest.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/compliance" className="text-sm text-navy-700 hover:underline">
          <ChevronLeft className="inline h-3 w-3" /> Compliance &amp; Security
        </Link>
        <h1 className="text-3xl font-bold mt-2 flex items-center gap-2">
          <FileText className="h-7 w-7 text-accent-500" /> Change Management
        </h1>
        <p className="text-slate-600 mt-1">
          SOX 404 ITGC + NIST CM-3.  Any change touching the financial/PCI/PII paths needs an
          approval record with separation of duties — requested-by, approved-by, and deployed-by
          must be three different people.
        </p>
      </div>

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Ticket</th>
              <th>Title</th>
              <th>Category</th>
              <th>Scope</th>
              <th>Status</th>
              <th>Requested</th>
              <th>Approved</th>
              <th>Deployed</th>
            </tr>
          </thead>
          <tbody>
            {items.map((c) => (
              <tr key={c.id}>
                <td className="font-mono text-xs">{c.ticketNumber}</td>
                <td>
                  <div className="font-medium text-navy-900">{c.title}</div>
                </td>
                <td className="text-xs">{c.category}</td>
                <td className="text-xs space-x-1">
                  {c.scopeFinancial && <GenericBadge tone="danger">SOX</GenericBadge>}
                  {c.scopePci && <GenericBadge tone="danger">PCI</GenericBadge>}
                  {c.scopePii && <GenericBadge tone="warn">PII</GenericBadge>}
                </td>
                <td>
                  <GenericBadge tone={STATUS_TONE[c.status as keyof typeof STATUS_TONE] ?? "neutral"}>
                    {c.status}
                  </GenericBadge>
                </td>
                <td className="text-xs">
                  <div>{c.requestedBy}</div>
                  <div className="text-slate-500">{fmtDate(c.createdAt)}</div>
                </td>
                <td className="text-xs">
                  <div>{c.approvedBy ?? "—"}</div>
                  <div className="text-slate-500">{fmtDate(c.approvedAt)}</div>
                </td>
                <td className="text-xs">
                  <div>{c.deployedBy ?? "—"}</div>
                  <div className="text-slate-500">{fmtDate(c.deployedAt)}</div>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={8} className="text-center text-slate-500 py-6">
                  No change requests on file.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
