import Link from "next/link";
import { ChevronLeft, Users } from "lucide-react";
import { prisma } from "@/lib/db";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtDate } from "@/lib/format";

export const dynamic = "force-dynamic";

const DECISION_TONE = {
  RETAIN: "success",
  REVOKE: "danger",
  MODIFY: "warn",
  LEAVE: "neutral",
} as const;

export default async function AccessReviewsPage() {
  const items = await prisma.accessReview.findMany({ orderBy: { decidedAt: "desc" } });

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/compliance" className="text-sm text-navy-700 hover:underline">
          <ChevronLeft className="inline h-3 w-3" /> Compliance &amp; Security
        </Link>
        <h1 className="text-3xl font-bold mt-2 flex items-center gap-2">
          <Users className="h-7 w-7 text-accent-500" /> Access Reviews
        </h1>
        <p className="text-slate-600 mt-1">
          SOX 404 + NIST AC-2(j) quarterly access certification.  Each row is one reviewer&apos;s
          decision for one user/role/system tuple.
        </p>
      </div>

      <div className="card overflow-hidden">
        <table className="table">
          <thead>
            <tr>
              <th>Period</th>
              <th>Subject</th>
              <th>System</th>
              <th>Role at review</th>
              <th>Decision</th>
              <th>Reviewer</th>
              <th>Decided</th>
            </tr>
          </thead>
          <tbody>
            {items.map((r) => (
              <tr key={r.id}>
                <td className="text-xs">{r.periodLabel}</td>
                <td className="text-xs font-mono">{r.subjectUserId.slice(-10)}</td>
                <td className="text-xs">{r.systemScope}</td>
                <td className="text-xs">{r.roleAtReview}</td>
                <td>
                  <GenericBadge tone={DECISION_TONE[r.decision as keyof typeof DECISION_TONE] ?? "neutral"}>
                    {r.decision}
                  </GenericBadge>
                </td>
                <td className="text-xs">{r.reviewerEmail}</td>
                <td className="text-xs">{fmtDate(r.decidedAt)}</td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center text-slate-500 py-6">
                  No access reviews on file — quarterly cadence required for SOX 404.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
