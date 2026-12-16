import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { RecordList } from "@/components/staff/RecordList";
import { fmtDate } from "@/lib/format";
import { ROLE_LABEL_GY } from "@/lib/roles";
import type { Role } from "@/lib/session";
import { SubPageHeader, plain } from "../_lib/SubPage";

export const dynamic = "force-dynamic";

const DECISION: Record<string, { label: string; tone: "success" | "danger" | "warn" | "neutral" }> = {
  RETAIN: { label: "Keep", tone: "success" },
  REVOKE: { label: "Remove", tone: "danger" },
  MODIFY: { label: "Change", tone: "warn" },
  LEAVE: { label: "Left", tone: "neutral" },
};

export default async function AccessReviewsPage() {
  const items = await prisma.accessReview.findMany({ orderBy: { decidedAt: "desc" } });
  const users = await prisma.user.findMany({
    where: { id: { in: items.map((i) => i.subjectUserId) } },
    select: { id: true, name: true },
  });
  const nameOf = new Map(users.map((u) => [u.id, u.name]));

  return (
    <div className="space-y-6">
      <SubPageHeader title="Access reviews" />
      <RecordList
        titleHeader="Person"
        empty="No access reviews recorded"
        columns={["Role", "Decision", "Reviewer", "Date"]}
        rows={items.map((r) => {
          const d = DECISION[r.decision];
          return {
            id: r.id,
            title: nameOf.get(r.subjectUserId) ?? "Former user",
            subtitle: r.periodLabel,
            cells: [
              ROLE_LABEL_GY[r.roleAtReview as Role] ?? plain(r.roleAtReview),
              <Badge key="d" tone={d?.tone ?? "neutral"} dot>{d?.label ?? plain(r.decision)}</Badge>,
              r.reviewerEmail,
              fmtDate(r.decidedAt),
            ],
          };
        })}
      />
    </div>
  );
}
