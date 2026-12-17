import { prisma } from "@/lib/db";
import { fmtDateTime } from "@/lib/format";
import { DRAFT_KIND_INFO, draftKey, type DraftKind, type DraftSummary } from "@/lib/drafts";

/** The signed-in user's draft of this kind as a dashboard summary (no answers), or null. */
export async function getDraftSummary(userId: string, kind: DraftKind): Promise<DraftSummary | null> {
  const d = await prisma.applicationDraft.findUnique({
    where: draftKey(userId, kind),
    select: { step: true, updatedAt: true },
  });
  if (!d) return null;
  const info = DRAFT_KIND_INFO[kind];
  return {
    kind,
    step: Math.min(d.step, info.steps - 1),
    steps: info.steps,
    label: info.label,
    href: info.href,
    updatedAt: d.updatedAt.toISOString(),
    savedLabel: fmtDateTime(d.updatedAt),
  };
}
